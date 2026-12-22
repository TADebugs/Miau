import { app, ipcMain, powerMonitor, type BrowserWindow } from "electron";
import { CHANNELS } from "../shared/ipc";
import { assertSender } from "./validation";
import { createCaptureService } from "./capture/service";
import { createCapturePlatform } from "./capture/darwin";
export function registerCaptureIpc(
  consoleWindow: () => BrowserWindow | undefined,
  companion: () => BrowserWindow | undefined,
  paused: () => boolean,
) {
  const service = createCaptureService({
    platform: createCapturePlatform(),
    paused,
    visible: () => {
      const win = companion();
      return (
        !!win &&
        !win.isDestroyed() &&
        win.isVisible() &&
        !win.webContents.isCrashed()
      );
    },
    changed: (state) => {
      for (const win of [consoleWindow(), companion()])
        if (win && !win.isDestroyed())
          win.webContents.send(CHANNELS.captureChanged, state);
    },
  });
  ipcMain.handle(CHANNELS.captureStatus, (event) => {
    assertSender(event, [consoleWindow(), companion()]);
    return service.status();
  });
  ipcMain.handle(CHANNELS.captureCommand, (event, value: unknown) => {
    // Companion can only cancel; settings/consent/capture originate in console.
    assertSender(event, [consoleWindow(), companion()]);
    if (
      event.sender !== consoleWindow()?.webContents &&
      !(
        value &&
        typeof value === "object" &&
        !Array.isArray(value) &&
        Object.keys(value).length === 1 &&
        (value as { type?: unknown }).type === "cancel"
      )
    )
      throw new Error("Forbidden sender");
    return service.command(value);
  });
  ipcMain.handle(CHANNELS.captureReady, (event, token: unknown) => {
    assertSender(event, [companion()]);
    if (typeof token !== "string" || !/^[0-9a-f-]{36}$/.test(token))
      throw new Error("Invalid indicator");
    service.acknowledge(token);
  });
  const disable = () => {
    void service.command({ type: "disable" });
  };
  powerMonitor.on("suspend", disable);
  powerMonitor.on("lock-screen", disable);
  app.on("before-quit", service.dispose);
  app.on("browser-window-created", (_event, win) => {
    win.on("hide", service.dispose);
    win.on("closed", service.dispose);
    win.webContents.on("render-process-gone", service.dispose);
    win.webContents.on("did-start-loading", service.dispose);
  });
  return service;
}
