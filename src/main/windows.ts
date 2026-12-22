import { BrowserWindow, screen } from "electron";
import { join } from "node:path";
import { CONFIG } from "../shared/config";
import { clampPosition } from "../shared/geometry";
export function reposition(win: BrowserWindow, x: number, y: number): void {
  const point = clampPosition(
    x,
    y,
    CONFIG.companion.width,
    CONFIG.companion.height,
    screen.getAllDisplays().map((display) => display.workArea),
  );
  win.setPosition(point.x, point.y);
}
export async function createWindow(
  companion: boolean,
  onCreated: (win: BrowserWindow) => void,
): Promise<BrowserWindow> {
  const size = companion ? CONFIG.companion : CONFIG.console;
  const win = new BrowserWindow({
    width: size.width,
    height: size.height,
    show: false,
    ...(companion
      ? {
          frame: false,
          transparent: true,
          resizable: false,
          hasShadow: false,
          focusable: false,
          skipTaskbar: true,
        }
      : {}),
    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      contextIsolation: true,
      sandbox: true,
      nodeIntegration: false,
    },
  });
  onCreated(win);
  win.webContents.on("will-navigate", (event) => event.preventDefault());
  win.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  win.webContents.session.setPermissionRequestHandler(
    (_contents, _permission, callback) => callback(false),
  );
  win.webContents.session.setPermissionCheckHandler(() => false);
  if (companion) {
    win.setAlwaysOnTop(true, "floating");
    win.setIgnoreMouseEvents(true, { forward: true });
  }
  if (process.env.ELECTRON_RENDERER_URL)
    await win.loadURL(
      process.env.ELECTRON_RENDERER_URL + (companion ? "?companion" : ""),
    );
  else
    await win.loadFile(join(__dirname, "../renderer/index.html"), {
      query: companion ? { companion: "" } : {},
    });
  return win;
}
