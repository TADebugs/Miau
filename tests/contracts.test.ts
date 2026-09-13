import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { CONFIG } from "../src/shared/config";
import { CHANNELS } from "../src/shared/ipc";
describe("T0 security boundary", () => {
  it("ships without capture, automatic spending, or updates", () => {
    expect(CONFIG.captureEnabled).toBe(false);
    expect(CONFIG.heartbeatEnabled).toBe(false);
    expect(CONFIG.updatesEnabled).toBe(false);
    expect(Object.values(CHANNELS)).toHaveLength(
      new Set(Object.values(CHANNELS)).size,
    );
  });
  it("exposes only one bridge object and never exposes raw ipc", () => {
    const source = readFileSync("src/preload/index.ts", "utf8");
    expect(source.match(/exposeInMainWorld/g)).toHaveLength(1);
    expect(source).toMatch(/exposeInMainWorld\(["']api["'],\s*api\)/);
  });
});
