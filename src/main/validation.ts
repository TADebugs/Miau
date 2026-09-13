import type { Action, Channels } from "../shared/ipc";
export function isAction(value: unknown): value is Action {
  return (
    typeof value === "string" &&
    [
      "pause",
      "resume",
      "console",
      "quit",
      "nudge-on",
      "nudge-off",
      "dismiss",
      "pet",
    ].includes(value)
  );
}
export function isDrag(
  value: unknown,
): value is Channels["miau:drag"]["request"] {
  if (!value || typeof value !== "object") return false;
  const data = value as Record<string, unknown>;
  return (
    typeof data.phase === "string" &&
    ["start", "move", "end"].includes(data.phase) &&
    typeof data.screenX === "number" &&
    Number.isFinite(data.screenX) &&
    typeof data.screenY === "number" &&
    Number.isFinite(data.screenY)
  );
}
