import { screen, type BrowserWindow } from "electron";
import { CONFIG } from "../shared/config";
import { CHANNELS, type Status, type Gaze } from "../shared/ipc";
import { gazeDirection } from "../shared/gaze";
// D22: main-only cursor sampling; send only a normalized direction, never log/persist cursor positions.
export function startGaze(
  window: () => BrowserWindow | undefined,
  status: () => Status,
): ReturnType<typeof setInterval> {
  let previous: Gaze | undefined;
  return setInterval(() => {
    const cat = window();
    if (!cat || cat.isDestroyed() || !cat.isVisible()) {
      previous = undefined;
      return;
    }
    const current = status();
    let direction: Gaze = { x: 0, y: 0 };
    if (!current.paused && current.state !== "sleeping") {
      const bounds = cat.getBounds();
      direction = gazeDirection(screen.getCursorScreenPoint(), {
        x: bounds.x + bounds.width * CONFIG.gazeOriginX,
        y: bounds.y + bounds.height * CONFIG.gazeOriginY,
      });
    }
    if (direction.x === previous?.x && direction.y === previous.y) return;
    previous = direction;
    cat.webContents.send(CHANNELS.gaze, direction);
  }, CONFIG.gazePollMs);
}
