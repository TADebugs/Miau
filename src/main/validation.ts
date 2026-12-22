import type { BrowserWindow, IpcMainInvokeEvent } from "electron";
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

export function assertSender(
  event: IpcMainInvokeEvent,
  windows: (BrowserWindow | undefined)[],
): void {
  if (
    !windows.some(
      (win) => win && !win.isDestroyed() && win.webContents === event.sender,
    ) ||
    event.senderFrame !== event.sender.mainFrame
  )
    throw new Error("Forbidden sender");
}
