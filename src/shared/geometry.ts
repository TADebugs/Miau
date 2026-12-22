export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}
export function clampPosition(
  x: number,
  y: number,
  width: number,
  height: number,
  areas: Rect[],
): { x: number; y: number } {
  if (!areas.length) throw new Error("No displays");
  const candidates = areas.map((area) => ({
    x: Math.round(
      Math.min(
        Math.max(x, area.x),
        Math.max(area.x, area.x + area.width - width),
      ),
    ),
    y: Math.round(
      Math.min(
        Math.max(y, area.y),
        Math.max(area.y, area.y + area.height - height),
      ),
    ),
  }));
  return candidates.reduce(
    (best, item) =>
      Math.hypot(item.x - x, item.y - y) < Math.hypot(best.x - x, best.y - y)
        ? item
        : best,
    candidates[0]!,
  );
}
