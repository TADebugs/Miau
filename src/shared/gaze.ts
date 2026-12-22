import { CONFIG } from "./config";
import type { Gaze } from "./ipc";
export function gazeDirection(cursor: Gaze, origin: Gaze): Gaze {
  const dx = cursor.x - origin.x;
  const dy = cursor.y - origin.y;
  const distance = Math.max(CONFIG.gazeReachPx, Math.hypot(dx, dy));
  if (!Number.isFinite(distance)) return { x: 0, y: 0 };
  return {
    x:
      Math.trunc((dx / distance) * CONFIG.gazePrecision) / CONFIG.gazePrecision,
    y:
      Math.trunc((dy / distance) * CONFIG.gazePrecision) / CONFIG.gazePrecision,
  };
}
