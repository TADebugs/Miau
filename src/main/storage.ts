import { readFile, writeFile, rename, mkdir } from "node:fs/promises";
import { join } from "node:path";
export interface Settings {
  x?: number;
  y?: number;
  nudgesEnabled: boolean;
}
export async function loadSettings(directory: string): Promise<Settings> {
  try {
    const value: unknown = JSON.parse(
      await readFile(join(directory, "settings.json"), "utf8"),
    );
    if (!value || typeof value !== "object")
      throw new Error("Invalid settings");
    const data = value as Record<string, unknown>;
    return {
      nudgesEnabled: data.nudgesEnabled === true,
      ...(typeof data.x === "number" &&
      Number.isFinite(data.x) &&
      typeof data.y === "number" &&
      Number.isFinite(data.y)
        ? { x: data.x, y: data.y }
        : {}),
    };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT")
      return { nudgesEnabled: false };
    throw new Error("Settings could not be loaded");
  }
}
let writes = Promise.resolve();
export function saveSettings(
  directory: string,
  settings: Settings,
): Promise<void> {
  // Serialize atomic replacements. A failed write is reported to its caller; next writes may recover.
  const task = writes.then(async () => {
    await mkdir(directory, { recursive: true });
    const destination = join(directory, "settings.json");
    await writeFile(destination + ".pending", JSON.stringify(settings), {
      mode: 0o600,
    });
    await rename(destination + ".pending", destination);
  });
  writes = task.catch(() => undefined);
  return task;
}
