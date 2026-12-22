import { powerMonitor } from "electron";
import { CONFIG } from "../shared/config";
import { transition } from "../shared/state/catMachine";
import type { Status } from "../shared/ipc";
interface Runtime {
  status(): Status;
  timing: { sessionStart: number; changedAt: number; bubbleUntil: number };
  setState(state: Status["state"]): void;
  showBubble(text: string): void;
  broadcast(): void;
}
export function startTimers(
  runtime: Runtime,
): ReturnType<typeof setInterval>[] {
  let nextBlink = Date.now() + CONFIG.blinkMinSeconds * CONFIG.msPerSecond;
  let lastNudge = 0;
  const idleTimer = setInterval(() => {
    const status = runtime.status();
    if (status.paused) return;
    const idle =
      powerMonitor.getSystemIdleTime() >= CONFIG.idleThresholdSeconds;
    if (idle) runtime.timing.sessionStart = Date.now();
    runtime.setState(
      transition(status.state, idle ? "IDLE" : "ACTIVITY", false),
    );
    if (
      !idle &&
      status.nudgesEnabled &&
      Date.now() - runtime.timing.sessionStart >= CONFIG.nudgeAfterMs &&
      Date.now() - lastNudge >= CONFIG.nudgeCooldownMs
    ) {
      runtime.showBubble("A little stretch? I’ll be here.");
      lastNudge = Date.now();
      runtime.timing.sessionStart = Date.now();
    }
  }, CONFIG.idlePollMs);
  const animationTimer = setInterval(() => {
    const status = runtime.status();
    const now = Date.now();
    if (status.bubble && now >= runtime.timing.bubbleUntil) {
      status.bubble = "";
      runtime.broadcast();
    }
    if (status.paused) return;
    if (
      (status.state === "blink" &&
        now - runtime.timing.changedAt >= CONFIG.blinkDurationMs) ||
      (status.state === "waking" &&
        now - runtime.timing.changedAt >= CONFIG.wakeDurationMs)
    )
      runtime.setState(transition(status.state, "SETTLED", false));
    if (now >= nextBlink) {
      runtime.setState(transition(runtime.status().state, "BLINK", false));
      nextBlink =
        now +
        (CONFIG.blinkMinSeconds +
          Math.random() * (CONFIG.blinkMaxSeconds - CONFIG.blinkMinSeconds)) *
          CONFIG.msPerSecond;
    }
  }, CONFIG.tickMs);
  return [idleTimer, animationTimer];
}
