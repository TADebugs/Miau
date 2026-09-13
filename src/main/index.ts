import { app, BrowserWindow, ipcMain, dialog } from "electron";
import { join } from "node:path";
import { CONFIG } from "../shared/config";
import { CHANNELS, type Status } from "../shared/ipc";
const windows = new Set<BrowserWindow>();
let quitting = false;
app.on("before-quit", () => { quitting = true; });
async function createWindow(companion: boolean): Promise<BrowserWindow> {
  const size = companion ? CONFIG.companion : CONFIG.console;
  const win = new BrowserWindow({
    width: size.width,
    height: size.height,
    show: !companion,
    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });
  windows.add(win);
  win.on("closed", () => windows.delete(win));
  win.webContents.on("will-navigate", (event) => event.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  if (process.env.ELECTRON_RENDERER_URL)
    await win.loadURL(process.env.ELECTRON_RENDERER_URL);
  else await win.loadFile(join(__dirname, "../renderer/index.html"));
  return win;
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", () => {
    const win = [...windows][0];
    win?.show();
    win?.focus();
  });
  void app
    .whenReady()
    .then(async () => {
      ipcMain.handle(CHANNELS.status, (event): Status => {
        if (
          ![...windows].some((win) => win.webContents === event.sender) ||
          event.senderFrame !== event.sender.mainFrame
        )
          throw new Error("Forbidden sender");
        return {
          state: "idle",
          paused: false,
          nudgesEnabled: false,
          bubble: "",
          persistenceError: false,
        };
      });
      await createWindow(false);
      await createWindow(true);
    })
    .catch(() => {
      if (quitting) return;
      dialog.showErrorBox(
        "Miau could not start",
        "Close Miau and try again. If this continues, rebuild the app.",
      );
      app.quit();
    });
  app.on("window-all-closed", () => app.quit());
}
