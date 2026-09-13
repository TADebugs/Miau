import type { CatState } from "../ipc";

export type CatEvent =
  "BLINK" | "SETTLED" | "IDLE" | "ACTIVITY" | "DRAG_START" | "DRAG_END";

/** Pure T0 behavior: no timers, operating-system calls, or model dependency. */
export function transition(
  state: CatState,
  event: CatEvent,
  paused: boolean,
): CatState {
  if (paused) return "idle";
  if (event === "DRAG_START") return "dragged";
  if (state === "dragged") return event === "DRAG_END" ? "idle" : state;

  switch (event) {
    case "IDLE":
      return "sleeping";
    case "ACTIVITY":
      return state === "sleeping" ? "waking" : state;
    case "BLINK":
      return state === "idle" ? "blink" : state;
    case "SETTLED":
      return state === "blink" || state === "waking" ? "idle" : state;
    case "DRAG_END":
      return state;
  }
}
