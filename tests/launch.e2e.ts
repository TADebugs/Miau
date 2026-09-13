import { test, expect, _electron as electron } from "@playwright/test";
test("M0 opens only the console and isolates both windows", async () => {
  const app = await electron.launch({ args: ["."] });
  try {
    const page = await app.firstWindow();
    await expect(
      page.getByRole("heading", { name: "A little company." }),
    ).toBeVisible();
    await expect.poll(async () => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length)).toBe(2);
    const flags = await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows().map((win) => ({
        visible: win.isVisible(),
        ...(
          win.webContents as unknown as {
            getLastWebPreferences(): {
              contextIsolation: boolean;
              sandbox: boolean;
              nodeIntegration: boolean;
            };
          }
        ).getLastWebPreferences(),
      })),
    );
    expect(flags).toHaveLength(2);
    expect(flags.filter((item) => item.visible)).toHaveLength(1);
    for (const item of flags) {
      expect(item.contextIsolation).toBe(true);
      expect(item.sandbox).toBe(true);
      expect(item.nodeIntegration).toBe(false);
    }
    expect(await page.evaluate(() => typeof window.api.status)).toBe(
      "function",
    );
    expect(await page.evaluate(() => "require" in window)).toBe(false);
  } finally {
    await app.close();
  }
});
