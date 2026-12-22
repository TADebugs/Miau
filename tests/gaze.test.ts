import { readFileSync } from "node:fs";
import { afterEach, expect, it, vi } from "vitest";
import { CONFIG } from "../src/shared/config";
import { gazeDirection } from "../src/shared/gaze";
const cursor = vi.hoisted(() => vi.fn(() => ({ x: 1000, y: 1000 })));
vi.mock("electron", () => ({ screen: { getCursorScreenPoint: cursor } }));
import { startGaze } from "../src/main/gaze";
import type { BrowserWindow } from "electron";
import type { Status } from "../src/shared/ipc";
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});
it("points toward the cursor and stays bounded, including negative displays", () => {
  expect(gazeDirection({ x: 0, y: 0 }, { x: 0, y: 0 })).toEqual({ x: 0, y: 0 });
  expect(gazeDirection({ x: -5000, y: 0 }, { x: -1000, y: 0 })).toEqual({
    x: -1,
    y: 0,
  });
  expect(gazeDirection({ x: 0, y: 5000 }, { x: 0, y: 0 })).toEqual({
    x: 0,
    y: 1,
  });
  expect(gazeDirection({ x: Infinity, y: 0 }, { x: 0, y: 0 })).toEqual({
    x: 0,
    y: 0,
  });
  const diagonal = gazeDirection({ x: 5000, y: 5000 }, { x: 0, y: 0 });
  expect(Math.hypot(diagonal.x, diagonal.y)).toBeLessThanOrEqual(1);
});
it("deduplicates movement and never samples while paused, asleep or hidden", () => {
  vi.useFakeTimers();
  const send = vi.fn();
  let visible = true;
  const state: Status = {
    state: "idle",
    paused: false,
    nudgesEnabled: false,
    bubble: "",
    persistenceError: false,
  };
  const win = {
    isDestroyed: () => false,
    isVisible: () => visible,
    getBounds: () => ({ x: 0, y: 0, width: 180, height: 180 }),
    webContents: { send },
  } as unknown as BrowserWindow;
  const timer = startGaze(
    () => win,
    () => state,
  );
  vi.advanceTimersByTime(CONFIG.gazePollMs * 2);
  expect(send).toHaveBeenCalledTimes(1);
  expect(cursor).toHaveBeenCalledTimes(2);
  state.paused = true;
  vi.advanceTimersByTime(CONFIG.gazePollMs);
  expect(send).toHaveBeenLastCalledWith("miau:gaze", { x: 0, y: 0 });
  expect(cursor).toHaveBeenCalledTimes(2);
  state.paused = false;
  state.state = "sleeping";
  vi.advanceTimersByTime(CONFIG.gazePollMs);
  expect(cursor).toHaveBeenCalledTimes(2);
  state.state = "idle";
  visible = false;
  vi.advanceTimersByTime(CONFIG.gazePollMs);
  expect(cursor).toHaveBeenCalledTimes(2);
  clearInterval(timer);
});

it("registers a single gaze sampler at startup, never on persistence", () => {
  expect(
    readFileSync("src/main/index.ts", "utf8").match(/startGaze\(/g),
  ).toHaveLength(1);
});
