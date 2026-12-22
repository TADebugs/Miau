import type { BrowserWindow } from "electron";
import { registerCaptureIpc } from "./capture-ipc";
import { registerSetupIpc } from "./setup-ipc";
export function registerServices(
  directory: string,
  consoleWindow: () => BrowserWindow | undefined,
  companion: () => BrowserWindow | undefined,
  paused: () => boolean,
) {
  registerSetupIpc(directory, consoleWindow);
  return registerCaptureIpc(consoleWindow, companion, paused);
}
