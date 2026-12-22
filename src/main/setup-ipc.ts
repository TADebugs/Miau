import { ipcMain, type BrowserWindow } from "electron";
import { CHANNELS } from "../shared/ipc";
import { createSetupService } from "./setup/service";
import { assertSender } from "./validation";
// Only the console can manage credentials or contact a provider during setup.
export function registerSetupIpc(
  directory: string,
  consoleWindow: () => BrowserWindow | undefined,
): void {
  const service = createSetupService(directory);
  ipcMain.handle(CHANNELS.setupStatus, async (event) => {
    assertSender(event, [consoleWindow()]);
    try {
      return await service.status();
    } catch {
      throw new Error("Provider setup unavailable");
    }
  });
  ipcMain.handle(CHANNELS.setupCommand, async (event, command: unknown) => {
    assertSender(event, [consoleWindow()]);
    try {
      return await service.command(command);
    } catch {
      throw new Error("Provider setup unavailable");
    }
  });
}
