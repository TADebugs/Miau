import { describe, expect, it } from "vitest";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { clampPosition } from "../src/shared/geometry";
import { isAction, isDrag } from "../src/main/validation";
import { loadSettings, saveSettings } from "../src/main/storage";
describe("display safety", () => {
  it("rescues a position from a disconnected screen", () => {
    expect(
      clampPosition(3000, 900, 180, 180, [
        { x: 0, y: 25, width: 1440, height: 875 },
      ]),
    ).toEqual({ x: 1260, y: 720 });
  });
  it("handles a left-hand display and negative coordinates", () => {
    expect(
      clampPosition(-500, 100, 180, 180, [
        { x: -1440, y: 0, width: 1440, height: 900 },
      ]),
    ).toEqual({ x: -500, y: 100 });
  });
});
it("rejects malformed privileged inputs", () => {
  expect(isDrag({ phase: ["start"], screenX: 0, screenY: 0 })).toBe(false);
  for (const value of [null, {}, "capture", "eval", 1])
    expect(isAction(value)).toBe(false);
  for (const value of [
    null,
    {},
    { phase: "move", screenX: NaN, screenY: 0 },
    { phase: "end", screenX: 0, screenY: Infinity },
  ])
    expect(isDrag(value)).toBe(false);
  expect(isAction("pause")).toBe(true);
  expect(isDrag({ phase: "start", screenX: 5, screenY: 5 })).toBe(true);
});
it("persists only validated settings and serializes atomic writes", async () => {
  const dir = await mkdtemp(join(tmpdir(), "miau-settings-"));
  try {
    expect(await loadSettings(dir)).toEqual({ nudgesEnabled: false });
    await Promise.all([
      saveSettings(dir, { x: 12, y: 24, nudgesEnabled: true }),
      saveSettings(dir, { x: 50, y: 80, nudgesEnabled: false }),
    ]);
    expect(await loadSettings(dir)).toEqual({
      x: 50,
      y: 80,
      nudgesEnabled: false,
    });
    expect(
      Object.keys(
        JSON.parse(await readFile(join(dir, "settings.json"), "utf8")),
      ),
    ).toEqual(["x", "y", "nudgesEnabled"]);
    await writeFile(join(dir, "settings.json"), "not json");
    await expect(loadSettings(dir)).rejects.toThrow(
      "Settings could not be loaded",
    );
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
});
