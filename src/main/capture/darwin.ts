import { app } from "electron";
import { release } from "node:os";
import { join } from "node:path";
import { CONFIG } from "../../shared/config";
import type { CapturePermissionStatus } from "../../shared/capture";
import type { CapturePlatform, WindowTarget } from "./platform";
import { runHelper } from "./native-runner";

function normalized(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/\p{Cf}/gu, "")
    .toLowerCase()
    .trim();
}
function safeText(value: unknown, max: number): value is string {
  return (
    typeof value === "string" &&
    normalized(value).length > 0 &&
    value.length <= max &&
    !/\p{Cc}/u.test(value)
  );
}
export function validNativeTarget(value: unknown): value is WindowTarget {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const target = value as Record<string, unknown>;
  return (
    Object.keys(target).sort().join(",") === "app,bundleId,id,pid,title" &&
    typeof target.id === "number" &&
    Number.isSafeInteger(target.id) &&
    target.id > 0 &&
    target.id <= 0xffffffff &&
    typeof target.pid === "number" &&
    Number.isSafeInteger(target.pid) &&
    target.pid > 0 &&
    target.pid <= 0x7fffffff &&
    target.pid !== process.pid &&
    [target.bundleId, target.app, target.title].every((text) =>
      safeText(text, CONFIG.captureTextMaxChars),
    )
  );
}
export function createCapturePlatform(): CapturePlatform {
  async function run(
    command: string,
    signal: AbortSignal,
    extra = {},
    limit: number = CONFIG.captureMetadataMaxBytes,
  ) {
    if (
      process.platform !== "darwin" ||
      app.isPackaged ||
      Number(release().split(".")[0]) < 23
    )
      throw new Error("platform-unavailable");
    return runHelper(
      join(app.getAppPath(), "out/native", CONFIG.captureHelperName),
      {
        command,
        parentPid: process.pid,
        limits: {
          maxBytes: CONFIG.captureMaxBytes,
          metadataMaxBytes: CONFIG.captureMetadataMaxBytes,
          maxEdge: CONFIG.captureMaxEdge,
          windowLimit: CONFIG.captureWindowLimit,
          textMaxChars: CONFIG.captureTextMaxChars,
          termMaxChars: CONFIG.captureTermMaxChars,
          blocklistLimit:
            CONFIG.captureBlocklistLimit + CONFIG.blocklist.length,
          jpegQuality: CONFIG.captureJpegQuality,
        },
        ...extra,
      },
      signal,
      limit,
    );
  }
  async function permission(
    command: string,
    signal: AbortSignal,
  ): Promise<CapturePermissionStatus> {
    try {
      const data: unknown = JSON.parse(
        (await run(command, signal)).toString("utf8"),
      );
      if (
        data &&
        typeof data === "object" &&
        "permission" in data &&
        Object.keys(data).length === 1 &&
        ["granted", "denied"].includes(String(data.permission))
      )
        return data.permission as CapturePermissionStatus;
      return "unknown";
    } catch (error) {
      if (signal.aborted) throw new Error("cancelled");
      if (error instanceof Error && error.message === "platform-unavailable")
        throw new Error("platform-unavailable");
      return "unknown";
    }
  }
  return {
    permission: () => permission("permission", new AbortController().signal),
    requestPermission: (signal) => permission("requestPermission", signal),
    windows: async (signal) => {
      let data: unknown;
      try {
        data = JSON.parse((await run("windows", signal)).toString("utf8"));
      } catch (error) {
        if (
          error instanceof Error &&
          ["permission-required", "cancelled", "platform-unavailable"].includes(
            error.message,
          )
        )
          throw error;
        throw new Error("capture-failed");
      }
      if (
        !Array.isArray(data) ||
        data.length > CONFIG.captureWindowLimit ||
        !data.every(validNativeTarget) ||
        new Set(data.map((target) => target.id)).size !== data.length
      )
        throw new Error("capture-failed");
      return data;
    },
    capture: async (target, blocklist, signal) => {
      if (
        !validNativeTarget(target) ||
        blocklist.length >
          CONFIG.captureBlocklistLimit + CONFIG.blocklist.length ||
        !blocklist.every((term) => safeText(term, CONFIG.captureTermMaxChars))
      )
        throw new Error("invalid-input");
      const terms = [...new Set([...CONFIG.blocklist, ...blocklist])];
      const fields = [target.app, target.bundleId, target.title].map((text) =>
        normalized(text),
      );
      if (
        terms.some((term) =>
          fields.some((field) => field.includes(normalized(term))),
        )
      )
        throw new Error("blocked-window");
      const image = await run(
        "capture",
        signal,
        { target, blocklist: terms },
        CONFIG.captureMaxBytes,
      );
      if (
        image.length < 4 ||
        image[0] !== 0xff ||
        image[1] !== 0xd8 ||
        image[image.length - 2] !== 0xff ||
        image[image.length - 1] !== 0xd9
      ) {
        image.fill(0);
        throw new Error("capture-failed");
      }
      return image;
    },
  };
}
