import { describe, expect, it } from "vitest";
import type { CatState } from "../src/shared/ipc";
import { transition, type CatEvent } from "../src/shared/state/catMachine";

const events: CatEvent[] = [
  "BLINK",
  "SETTLED",
  "IDLE",
  "ACTIVITY",
  "DRAG_START",
  "DRAG_END",
];
const expected: Record<CatState, Record<CatEvent, CatState>> = {
  idle: {
    BLINK: "blink",
    SETTLED: "idle",
    IDLE: "sleeping",
    ACTIVITY: "idle",
    DRAG_START: "dragged",
    DRAG_END: "idle",
  },
  blink: {
    BLINK: "blink",
    SETTLED: "idle",
    IDLE: "sleeping",
    ACTIVITY: "blink",
    DRAG_START: "dragged",
    DRAG_END: "blink",
  },
  sleeping: {
    BLINK: "sleeping",
    SETTLED: "sleeping",
    IDLE: "sleeping",
    ACTIVITY: "waking",
    DRAG_START: "dragged",
    DRAG_END: "sleeping",
  },
  waking: {
    BLINK: "waking",
    SETTLED: "idle",
    IDLE: "sleeping",
    ACTIVITY: "waking",
    DRAG_START: "dragged",
    DRAG_END: "waking",
  },
  dragged: {
    BLINK: "dragged",
    SETTLED: "dragged",
    IDLE: "dragged",
    ACTIVITY: "dragged",
    DRAG_START: "dragged",
    DRAG_END: "idle",
  },
};
const states = Object.keys(expected) as CatState[];

describe("T0 state transitions", () => {
  for (const state of states) {
    for (const event of events) {
      it(`${state} + ${event} follows the behavior table`, () => {
        expect(transition(state, event, false)).toBe(expected[state][event]);
      });
      it(`pause overrides ${state} + ${event}`, () => {
        expect(transition(state, event, true)).toBe("idle");
      });
    }
  }

  it("completes a blink, sleep, wake, and drag lifecycle", () => {
    let state: CatState = "idle";
    const lifecycle: [CatEvent, CatState][] = [
      ["BLINK", "blink"],
      ["SETTLED", "idle"],
      ["IDLE", "sleeping"],
      ["ACTIVITY", "waking"],
      ["SETTLED", "idle"],
      ["DRAG_START", "dragged"],
      ["IDLE", "dragged"],
      ["ACTIVITY", "dragged"],
      ["DRAG_END", "idle"],
    ];
    for (const [event, next] of lifecycle) {
      state = transition(state, event, false);
      expect(state).toBe(next);
    }
  });

  it("drag interrupts every state and remains active until release", () => {
    for (const state of states) {
      let result = transition(state, "DRAG_START", false);
      for (const event of events.filter((event) => event !== "DRAG_END")) {
        result = transition(result, event, false);
        expect(result).toBe("dragged");
      }
      expect(transition(result, "DRAG_END", false)).toBe("idle");
    }
  });

  it("stays idle throughout pause and can resume normal behavior", () => {
    let state: CatState = "sleeping";
    for (const event of events) {
      state = transition(state, event, true);
      expect(state).toBe("idle");
    }
    expect(transition(state, "BLINK", false)).toBe("blink");
  });
});
