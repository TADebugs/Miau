import { registerServices } from "./services";
import { startGaze } from "./gaze";
import { startTimers } from "./timers";
import {
  app,
  BrowserWindow,
  ipcMain,
  dialog,
  screen,
  powerMonitor,
  globalShortcut,
} from "electron";
import { CONFIG } from "../shared/config";
import { CHANNELS, type Status } from "../shared/ipc";
import { transition } from "../shared/state/catMachine";
import { createWindow, reposition } from "./windows";
import { loadSettings, saveSettings, type Settings } from "./storage";
import { isAction, isDrag, assertSender } from "./validation";
let consoleWindow: BrowserWindow | undefined,
  companion: BrowserWindow | undefined;
let capture: ReturnType<typeof registerServices> | undefined;
let quitting = false;
let settings: Settings = { nudgesEnabled: false };
let status: Status = {
  state: "idle",
  paused: false,
  nudgesEnabled: false,
  bubble: "",
  persistenceError: false,
};
let drag:
  { screenX: number; screenY: number; x: number; y: number } | undefined;
const timing = {
  sessionStart: Date.now(),
  changedAt: Date.now(),
  bubbleUntil: 0,
};
const timers: ReturnType<typeof setInterval>[] = [];
app.setName(CONFIG.appId);
const directory = () => app.getPath("userData");
function broadcast(): void {
  for (const win of [consoleWindow, companion])
    if (win && !win.isDestroyed())
      win.webContents.send(CHANNELS.changed, status);
}
function setState(state: Status["state"]): void {
  if (state !== status.state) {
    status = { ...status, state };
    timing.changedAt = Date.now();
    broadcast();
  }
}
function showBubble(text: string): void {
  status.bubble = text;
  timing.bubbleUntil = Date.now() + CONFIG.bubbleDurationMs;
  broadcast();
}
function persist(): void {
  void saveSettings(directory(), settings)
    .then(() => {
      status.persistenceError = false;
      broadcast();
    })
    .catch(() => {
      status.persistenceError = true;
      broadcast();
    });
}
function togglePause(paused: boolean): void {
  status.paused = paused;
  capture?.pauseChanged();
  status.bubble = "";
  drag = undefined;
  timing.sessionStart = Date.now();
  setState("idle");
  broadcast();
}
function registerIpc(): void {
  ipcMain.handle(CHANNELS.status, (event) => {
    assertSender(event, [consoleWindow, companion]);
    return status;
  });
  ipcMain.handle(CHANNELS.action, (event, value: unknown) => {
    assertSender(event, [consoleWindow, companion]);
    if (!isAction(value)) throw new Error("Invalid action");
    switch (value) {
      case "pause":
        togglePause(true);
        break;
      case "resume":
        togglePause(false);
        break;
      case "console":
        consoleWindow?.show();
        consoleWindow?.focus();
        break;
      case "quit":
        app.quit();
        break;
      case "nudge-on":
      case "nudge-off":
        settings.nudgesEnabled = value === "nudge-on";
        status.nudgesEnabled = settings.nudgesEnabled;
        timing.sessionStart = Date.now();
        persist();
        break;
      case "dismiss":
        status.bubble = "";
        break;
      case "pet":
        if (!status.paused) showBubble("Happy to keep you company.");
        break;
    }
    broadcast();
    return status;
  });
  ipcMain.handle(CHANNELS.hitTest, (event, value: unknown) => {
    assertSender(event, [companion]);
    if (typeof value !== "boolean") throw new Error("Invalid hit test");
    companion?.setIgnoreMouseEvents(!value, { forward: true });
  });
  ipcMain.handle(CHANNELS.drag, (event, value: unknown) => {
    assertSender(event, [companion]);
    if (!isDrag(value) || !companion) throw new Error("Invalid drag");
    if (value.phase === "start") {
      const [x, y] = companion.getPosition();
      drag = { screenX: value.screenX, screenY: value.screenY, x: x!, y: y! };
      setState(transition(status.state, "DRAG_START", status.paused));
    } else if (drag) {
      reposition(
        companion,
        drag.x + value.screenX - drag.screenX,
        drag.y + value.screenY - drag.screenY,
      );
      if (value.phase === "end") {
        const [x, y] = companion.getPosition();
        settings = { ...settings, x, y };
        drag = undefined;
        persist();
        setState(transition(status.state, "DRAG_END", status.paused));
      }
    }
  });
}
app.on("before-quit", () => {
  quitting = true;
  for (const timer of timers) clearInterval(timer);
  globalShortcut.unregisterAll();
});
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", () => {
    consoleWindow?.show();
    consoleWindow?.focus();
  });
  void app
    .whenReady()
    .then(async () => {
      try {
        settings = await loadSettings(directory());
      } catch {
        status.persistenceError = true;
      }
      status.nudgesEnabled = settings.nudgesEnabled;
      registerIpc();
      capture = registerServices(
        directory(),
        () => consoleWindow,
        () => companion,
        () => status.paused,
      );
      await createWindow(false, (win) => {
        consoleWindow = win;
      });
      await createWindow(true, (win) => {
        companion = win;
      });
      if (!consoleWindow || !companion) throw new Error("Missing windows");
      const area = screen.getPrimaryDisplay().workArea;
      reposition(
        companion,
        settings.x ??
          area.x +
            area.width -
            CONFIG.companion.width -
            CONFIG.companion.margin,
        settings.y ??
          area.y +
            area.height -
            CONFIG.companion.height -
            CONFIG.companion.margin,
      );
      consoleWindow.show();
      companion.showInactive();
      app.dock?.hide();
      consoleWindow.on("close", (event) => {
        if (!quitting) {
          event.preventDefault();
          consoleWindow?.hide();
        }
      });
      companion.on("closed", () => {
        companion = undefined;
      });
      const clampCompanion = () => {
        if (companion) {
          const [x, y] = companion.getPosition();
          reposition(companion, x!, y!);
        }
      };
      screen.on("display-added", clampCompanion);
      screen.on("display-removed", clampCompanion);
      screen.on("display-metrics-changed", clampCompanion);
      powerMonitor.on("resume", () => {
        timing.sessionStart = Date.now();
        setState(transition(status.state, "ACTIVITY", status.paused));
      });
      if (
        !globalShortcut.register(CONFIG.shortcut, () =>
          togglePause(!status.paused),
        )
      )
        showBubble("Pause shortcut unavailable. Use the console.");
      timers.push(
        ...startTimers({
          status: () => status,
          timing,
          setState,
          showBubble,
          broadcast,
        }),
      );
      const gaze = startGaze(
        () => companion,
        () => status,
      );
      timers.push(gaze);
      broadcast();
    })
    .catch(() => {
      if (!quitting) {
        dialog.showErrorBox(
          "Miau could not start",
          "Close Miau and try again.",
        );
        app.quit();
      }
    });
  app.on("window-all-closed", () => app.quit());
}
