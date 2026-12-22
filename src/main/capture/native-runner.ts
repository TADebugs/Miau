import { spawn } from "node:child_process";
import { CONFIG } from "../../shared/config";
const reasons = new Set([
  "invalid-input",
  "permission-required",
  "unknown-window",
  "window-changed",
  "blocked-window",
  "capture-failed",
]);
export async function runHelper(
  path: string,
  input: object,
  signal: AbortSignal,
  maxBytes: number,
): Promise<Buffer> {
  if (signal.aborted) throw new Error("cancelled");
  const data = Buffer.from(JSON.stringify(input));
  if (data.length > CONFIG.captureMetadataMaxBytes)
    throw new Error("invalid-input");
  return new Promise((resolve, reject) => {
    const child = spawn(path, [], {
      stdio: ["pipe", "pipe", "ignore"],
      shell: false,
    });
    const chunks: Buffer[] = [];
    let length = 0;
    let finished = false;
    const cleanup = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", cancel);
    };
    const fail = (reason: string) => {
      if (finished) return;
      finished = true;
      cleanup();
      child.kill("SIGKILL");
      for (const chunk of chunks) chunk.fill(0);
      reject(new Error(reason));
    };
    const cancel = () => fail("cancelled");
    const timer = setTimeout(
      () => fail("capture-failed"),
      CONFIG.captureTimeoutMs,
    );
    signal.addEventListener("abort", cancel, { once: true });
    child.on("error", () => fail("platform-unavailable"));
    child.stdin.on("error", () => fail("capture-failed"));
    child.stdout.on("data", (chunk: Buffer) => {
      if (finished) {
        chunk.fill(0);
        return;
      }
      length += chunk.length;
      if (length > maxBytes) {
        chunk.fill(0);
        fail("capture-failed");
        return;
      }
      chunks.push(chunk);
    });
    child.on("close", (code: number | null) => {
      if (finished) return;
      if (signal.aborted) {
        cancel();
        return;
      }
      const output = Buffer.concat(chunks);
      for (const chunk of chunks) chunk.fill(0);
      if (code !== 0) {
        let reason = "capture-failed";
        try {
          const parsed: unknown = JSON.parse(output.toString("utf8"));
          if (
            parsed &&
            typeof parsed === "object" &&
            "error" in parsed &&
            typeof parsed.error === "string" &&
            reasons.has(parsed.error)
          )
            reason = parsed.error;
        } catch {
          reason = "capture-failed";
        }
        output.fill(0);
        fail(reason);
        return;
      }
      finished = true;
      cleanup();
      resolve(output);
    });
    if (signal.aborted) cancel();
    else child.stdin.end(data);
  });
}
