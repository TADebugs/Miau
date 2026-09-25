import { randomUUID } from "node:crypto";
import { CONFIG } from "../../shared/config";
import type {
  CaptureState,
  CaptureResult,
  CaptureReason,
  CaptureCommand,
} from "../../shared/capture";
import type { CapturePlatform, WindowTarget } from "./platform";
import { canCapture, knownWindow, sameWindow } from "./canCapture";
import { isCaptureCommand } from "./validation";
import { createIndicator } from "./indicator";
interface Dependencies {
  platform: CapturePlatform;
  paused(): boolean;
  visible(): boolean;
  changed(state: CaptureState): void;
}
// Consent and target metadata deliberately expire on every process restart.
export function createCaptureService(deps: Dependencies) {
  const state: CaptureState = {
    enabled: false,
    consented: false,
    paused: false,
    snoozedUntil: 0,
    permission: "unknown",
    phase: "idle",
    indicatorToken: null,
    windows: [],
    blocklist: [...CONFIG.blocklist],
    lastResult: null,
  };
  const targets = new Map<string, WindowTarget>();
  const indicator = createIndicator();
  let active: AbortController | undefined;
  const snapshot = (): CaptureState => ({
    ...state,
    paused: deps.paused(),
    windows: state.windows.map((w) => ({ ...w })),
    blocklist: [...state.blocklist],
  });
  const publish = () => deps.changed(snapshot());
  const forget = () => {
    targets.clear();
    state.windows = [];
  };
  const cancel = () => {
    active?.abort();
    forget();
  };
  const gate = (
    stage: "permission" | "list" | "capture",
    target?: WindowTarget,
  ) =>
    canCapture({
      ...state,
      stage,
      target,
      paused: deps.paused(),
      now: Date.now(),
      cancelled: active?.signal.aborted ?? false,
    });
  const check = (
    stage: "permission" | "list" | "capture",
    target?: WindowTarget,
  ) => {
    const reason = gate(stage, target);
    if (reason) throw new Error(reason);
  };
  const result = (reason?: CaptureReason): CaptureResult =>
    reason
      ? { ok: false, reason, state: snapshot() }
      : { ok: true, state: snapshot() };
  async function inspect(signal: AbortSignal) {
    check("permission");
    state.permission = await deps.platform.permission();
    check("list");
    return deps.platform.windows(signal);
  }
  async function perform(command: CaptureCommand, signal: AbortSignal) {
    if (command.type === "permission") {
      check("permission");
      state.phase = "permission";
      publish();
      state.permission = await deps.platform.requestPermission(signal);
      check("permission");
      if (state.permission !== "granted")
        throw new Error("permission-required");
    } else if (command.type === "refresh") {
      state.phase = "listing";
      forget();
      publish();
      const windows = await inspect(signal);
      check("list");
      for (const target of windows.slice(0, CONFIG.captureWindowLimit)) {
        if (!knownWindow(target) || gate("capture", target)) continue;
        const id = randomUUID();
        targets.set(id, { ...target });
        state.windows.push({ id, app: target.app, title: target.title });
      }
    } else if (command.type === "capture") {
      const target = targets.get(command.id);
      check("capture", target);
      if (!target) throw new Error("unknown-window");
      if (!deps.visible()) throw new Error("indicator-unavailable");
      state.phase = "preparing";
      state.indicatorToken = randomUUID();
      const ready = indicator.wait(state.indicatorToken, signal);
      publish();
      await ready;
      check("capture", target);
      const current = (await inspect(signal)).find(
        (window) => window.id === target.id,
      );
      check("capture", current);
      if (!current || !sameWindow(target, current))
        throw new Error("window-changed");
      if (!deps.visible()) throw new Error("indicator-unavailable");
      state.phase = "capturing";
      publish();
      let image: Buffer | undefined;
      try {
        check("capture", current);
        image = await deps.platform.capture(current, state.blocklist, signal);
        check("capture", current);
        if (!deps.visible()) throw new Error("indicator-unavailable");
        if (!image.length || image.length > CONFIG.captureMaxBytes)
          throw new Error("capture-failed");
        // M4a validates capture only. No frame crosses IPC or reaches a provider.
        state.lastResult = "checked";
      } finally {
        image?.fill(0);
        image = undefined;
        forget();
      }
    }
  }
  const reasons: readonly string[] = [
    "disabled",
    "consent-required",
    "paused",
    "snoozed",
    "permission-required",
    "unknown-window",
    "blocked-window",
    "window-changed",
    "cancelled",
    "busy",
    "indicator-unavailable",
    "platform-unavailable",
    "capture-failed",
  ];
  return {
    status: snapshot,
    acknowledge: (token: string) => {
      if (deps.visible()) indicator.acknowledge(token);
    },
    pauseChanged: () => {
      if (deps.paused()) cancel();
      publish();
    },
    dispose: cancel,
    async command(value: unknown): Promise<CaptureResult> {
      if (!isCaptureCommand(value)) return result("invalid-input");
      switch (value.type) {
        case "disable":
          cancel();
          state.enabled = false;
          state.consented = false;
          state.lastResult = null;
          publish();
          return result();
        case "cancel":
          cancel();
          state.lastResult = "cancelled";
          publish();
          return result();
        case "snooze":
          cancel();
          state.snoozedUntil = Date.now() + CONFIG.captureSnoozeMs;
          publish();
          return result();
        case "unsnooze":
          state.snoozedUntil = 0;
          publish();
          return result();
        case "blocklist":
          cancel();
          state.blocklist = [
            ...new Set([
              ...CONFIG.blocklist,
              ...value.terms.map((t) => t.trim()),
            ]),
          ];
          publish();
          return result();
        case "enable":
          if (active) return result("busy");
          state.consented = true;
          state.enabled = true;
          state.lastResult = null;
          publish();
          return result();
      }
      if (active) return result("busy");
      active = new AbortController();
      const timeout = setTimeout(
        () => active?.abort(),
        CONFIG.captureTimeoutMs,
      );
      state.lastResult = null;
      let failure: CaptureReason | undefined;
      try {
        check("permission");
        await perform(value, active.signal);
      } catch (error) {
        const reason: CaptureReason = active.signal.aborted
          ? "cancelled"
          : error instanceof Error && reasons.includes(error.message)
            ? (error.message as CaptureReason)
            : "capture-failed";
        state.lastResult = reason;
        forget();
        failure = reason;
      } finally {
        clearTimeout(timeout);
        active = undefined;
        state.phase = "idle";
        state.indicatorToken = null;
        publish();
      }
      return result(failure);
    },
  };
}
