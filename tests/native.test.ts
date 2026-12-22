import { EventEmitter } from "node:events";
import { PassThrough } from "node:stream";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CONFIG } from "../src/shared/config";
const mocks = vi.hoisted(() => ({ spawn: vi.fn(), packaged: false }));
vi.mock("node:child_process", () => ({ spawn: mocks.spawn }));
vi.mock("electron", () => ({
  app: {
    getAppPath: () => "/application",
    get isPackaged() {
      return mocks.packaged;
    },
  },
}));
vi.mock("node:os", () => ({ release: () => "23.0.0" }));
import { runHelper } from "../src/main/capture/native-runner";
import {
  createCapturePlatform,
  validNativeTarget,
} from "../src/main/capture/darwin";

function child() {
  return Object.assign(new EventEmitter(), {
    stdin: new PassThrough(),
    stdout: new PassThrough(),
    kill: vi.fn(),
  });
}
let processMock: ReturnType<typeof child>;
beforeEach(() => {
  processMock = child();
  mocks.spawn.mockReset().mockReturnValue(processMock);
  mocks.packaged = false;
});
afterEach(() => {
  vi.useRealTimers();
});
const signal = () => new AbortController().signal;

describe("bounded native subprocess protocol", () => {
  it("uses fixed executable without shell, bounded stdin and no stderr", async () => {
    const result = runHelper(
      "/fixed/helper",
      { command: "permission" },
      signal(),
      100,
    );
    expect(mocks.spawn).toHaveBeenCalledWith("/fixed/helper", [], {
      shell: false,
      stdio: ["pipe", "pipe", "ignore"],
    });
    processMock.stdout.emit("data", Buffer.from('{"permission":"denied"}'));
    processMock.emit("close", 0);
    expect((await result).toString()).toBe('{"permission":"denied"}');
  });
  it("refuses already-cancelled work before spawning", async () => {
    const controller = new AbortController();
    controller.abort();
    await expect(
      runHelper("/fixed/helper", {}, controller.signal, 100),
    ).rejects.toThrow("cancelled");
    expect(mocks.spawn).not.toHaveBeenCalled();
  });
  it("kills helper and clears buffered bytes when aborted", async () => {
    const controller = new AbortController();
    const result = runHelper("/fixed/helper", {}, controller.signal, 100);
    const bytes = Buffer.from("private content");
    processMock.stdout.emit("data", bytes);
    controller.abort();
    await expect(result).rejects.toThrow("cancelled");
    expect(processMock.kill).toHaveBeenCalledWith("SIGKILL");
    expect(bytes.every((value) => value === 0)).toBe(true);
  });
  it("kills oversized output and does not expose it", async () => {
    const result = runHelper("/fixed/helper", {}, signal(), 10);
    processMock.stdout.emit("data", Buffer.from("sensitive oversized content"));
    await expect(result).rejects.toThrow(/^capture-failed$/);
    expect(processMock.kill).toHaveBeenCalledWith("SIGKILL");
  });
  it("rejects oversized input before spawning", async () => {
    await expect(
      runHelper(
        "/fixed/helper",
        { data: "x".repeat(CONFIG.captureMetadataMaxBytes) },
        signal(),
        100,
      ),
    ).rejects.toThrow("invalid-input");
    expect(mocks.spawn).not.toHaveBeenCalled();
  });
  it("kills a helper that exceeds the configured timeout", async () => {
    vi.useFakeTimers();
    const result = runHelper("/fixed/helper", {}, signal(), 100);
    const assertion = expect(result).rejects.toThrow("capture-failed");
    await vi.advanceTimersByTimeAsync(CONFIG.captureTimeoutMs);
    await assertion;
    expect(processMock.kill).toHaveBeenCalledWith("SIGKILL");
  });
  it.each([
    '{"error":"blocked-window"}',
    '{"error":"sensitive title"}',
    "private error",
  ])("accepts static errors only: %s", async (body) => {
    const result = runHelper("/fixed/helper", {}, signal(), 100);
    processMock.stdout.emit("data", Buffer.from(body));
    processMock.emit("close", 1);
    await expect(result).rejects.toThrow(
      body.includes("blocked-window") ? /^blocked-window$/ : /^capture-failed$/,
    );
  });
  it("redacts spawn failures", async () => {
    const result = runHelper("/fixed/helper", {}, signal(), 100);
    processMock.emit("error", new Error("private path"));
    await expect(result).rejects.toThrow(/^platform-unavailable$/);
  });
});

const target = {
  id: 42,
  pid: 123,
  bundleId: "com.example.editor",
  app: "Editor",
  title: "Notes",
};
describe("native target validation", () => {
  it("rejects empty, control, unknown, excessive and own-process metadata", () => {
    expect(validNativeTarget(target)).toBe(true);
    for (const bad of [
      { ...target, title: "" },
      { ...target, title: "\nsecret" },
      { ...target, title: "x".repeat(CONFIG.captureTextMaxChars + 1) },
      { ...target, pid: process.pid },
      { ...target, id: -1 },
      { ...target, extra: true },
      null,
    ])
      expect(validNativeTarget(bad)).toBe(false);
  });
});

describe.runIf(process.platform === "darwin")("Darwin adapter", () => {
  it("fails closed for packaged builds", async () => {
    mocks.packaged = true;
    await expect(createCapturePlatform().permission()).rejects.toThrow(
      "platform-unavailable",
    );
    await expect(createCapturePlatform().windows(signal())).rejects.toThrow(
      "platform-unavailable",
    );
    expect(mocks.spawn).not.toHaveBeenCalled();
  });
  it("rejects malformed metadata and duplicate targets", async () => {
    for (const body of [
      { app: "bad" },
      [target, target],
      [{ ...target, title: "" }],
    ]) {
      processMock = child();
      mocks.spawn.mockReturnValue(processMock);
      const result = createCapturePlatform().windows(signal());
      processMock.stdout.emit("data", Buffer.from(JSON.stringify(body)));
      processMock.emit("close", 0);
      await expect(result).rejects.toThrow("capture-failed");
    }
  });
  it("uses the fixed helper path and passes window-only request identity", async () => {
    const result = createCapturePlatform().capture(target, [], signal());
    const request = JSON.parse(processMock.stdin.read().toString());
    expect(request.target).toEqual(target);
    expect(request.command).toBe("capture");
    expect(request.blocklist).toEqual(CONFIG.blocklist);
    expect(mocks.spawn.mock.calls[0]?.[0]).toBe(
      `/application/out/native/${CONFIG.captureHelperName}`,
    );
    processMock.stdout.emit("data", Buffer.from([0xff, 0xd8, 0xff, 0xd9]));
    processMock.emit("close", 0);
    expect(await result).toEqual(Buffer.from([0xff, 0xd8, 0xff, 0xd9]));
  });
  it("blocks default/custom NFKC case-insensitive matches before spawning", async () => {
    await expect(
      createCapturePlatform().capture(
        { ...target, title: "ＢＡＮＫ page" },
        [],
        signal(),
      ),
    ).rejects.toThrow("blocked-window");
    await expect(
      createCapturePlatform().capture(target, ["ＥＤＩＴＯＲ"], signal()),
    ).rejects.toThrow("blocked-window");
    expect(mocks.spawn).not.toHaveBeenCalled();
  });
  it("does not let Unicode format characters bypass the blocklist", async () => {
    await expect(
      createCapturePlatform().capture(
        { ...target, title: "ba\u200bnk" },
        [],
        signal(),
      ),
    ).rejects.toThrow("blocked-window");
    expect(mocks.spawn).not.toHaveBeenCalled();
  });
  it("accepts the combined default and maximum custom blocklist", async () => {
    const custom = Array.from(
      { length: CONFIG.captureBlocklistLimit },
      (_, i) => `custom-denied-${i}`,
    );
    const result = createCapturePlatform().capture(
      target,
      [...CONFIG.blocklist, ...custom],
      signal(),
    );
    processMock.stdout.emit("data", Buffer.from([0xff, 0xd8, 0xff, 0xd9]));
    processMock.emit("close", 0);
    await expect(result).resolves.toHaveLength(4);
  });
  it("rejects non-JPEG output", async () => {
    const result = createCapturePlatform().capture(target, [], signal());
    processMock.stdout.emit("data", Buffer.from("not a jpeg"));
    processMock.emit("close", 0);
    await expect(result).rejects.toThrow("capture-failed");
  });
});
