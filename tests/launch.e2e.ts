import { test, expect, _electron as electron } from "@playwright/test";
import { mkdtemp, rm, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
test("T0 companion: isolated windows, interaction, validated IPC and persistence", async () => {
  const profile = await mkdtemp(join(tmpdir(), "miau-e2e-"));
  const launch = () =>
    electron.launch({ args: [".", "--user-data-dir=" + profile] });
  let app = await launch();
  try {
    const page = await app.firstWindow();
    await expect(
      page.getByRole("heading", { name: "Your quiet desk companion." }),
    ).toBeVisible();
    await expect
      .poll(async () =>
        app.evaluate(
          ({ BrowserWindow }) => BrowserWindow.getAllWindows().length,
        ),
      )
      .toBe(2);
    await expect
      .poll(async () =>
        app.evaluate(
          ({ BrowserWindow }) =>
            BrowserWindow.getAllWindows().filter((win) => win.isVisible())
              .length,
        ),
      )
      .toBe(2);
    const windows = await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows().map((win) => ({
        visible: win.isVisible(),
        top: win.isAlwaysOnTop(),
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
    expect(windows.filter((w) => w.visible)).toHaveLength(2);
    expect(windows.some((w) => w.top)).toBe(true);
    for (const win of windows) {
      expect(win.contextIsolation).toBe(true);
      expect(win.sandbox).toBe(true);
      expect(win.nodeIntegration).toBe(false);
    }
    expect(await page.evaluate(() => "require" in window)).toBe(false);
    await page.getByRole("button", { name: "Pause", exact: false }).click();
    expect(await page.evaluate(() => window.api.status())).toMatchObject({
      paused: true,
      state: "idle",
    });
    await page.getByRole("button", { name: "Wake up", exact: false }).click();
    await page
      .getByRole("switch", { name: "Gentle stretch reminders" })
      .click();
    await expect(page.getByRole("switch")).toHaveAttribute(
      "aria-checked",
      "true",
    );
    await expect(
      page.evaluate(() => window.api.action("capture" as never)),
    ).rejects.toThrow("Invalid action");
    await expect(
      page.evaluate(() =>
        window.api.drag({ phase: "start", screenX: 0, screenY: 0 }),
      ),
    ).rejects.toThrow("Forbidden sender");
    const cat = app
      .windows()
      .find((window) => window.url().includes("companion"))!;
    expect(
      await cat.evaluate(
        () => getComputedStyle(document.documentElement).backgroundColor,
      ),
    ).toBe("rgba(0, 0, 0, 0)");
    await app.evaluate(({ screen, BrowserWindow }) => {
      screen.getCursorScreenPoint = () => {
        const bounds = BrowserWindow.getAllWindows()
          .find((win) => win.isAlwaysOnTop())!
          .getBounds();
        return { x: bounds.x - 1000, y: bounds.y - 1000 };
      };
    });
    await expect
      .poll(async () =>
        Number(await cat.locator(".cat-pupils").getAttribute("data-gaze-x")),
      )
      .toBeLessThan(-0.5);
    await app.evaluate(({ screen, BrowserWindow }) => {
      screen.getCursorScreenPoint = () => {
        const bounds = BrowserWindow.getAllWindows()
          .find((win) => win.isAlwaysOnTop())!
          .getBounds();
        return { x: bounds.x + 1000, y: bounds.y + 1000 };
      };
    });
    await expect
      .poll(async () =>
        Number(await cat.locator(".cat-pupils").getAttribute("data-gaze-x")),
      )
      .toBeGreaterThan(0.5);
    await page.evaluate(() => window.api.action("pause"));
    await expect(cat.locator(".cat-pupils")).toHaveAttribute(
      "data-gaze-x",
      "0",
    );
    await page.evaluate(() => window.api.action("resume"));
    await cat.evaluate(async () => {
      await window.api.drag({ phase: "start", screenX: 10, screenY: 10 });
      await window.api.drag({ phase: "end", screenX: 50, screenY: 50 });
      await window.api.action("pet");
    });
    await expect(
      cat.getByRole("button", { name: "Dismiss message" }),
    ).toHaveText("Happy to keep you company.");
    await expect
      .poll(
        async () =>
          JSON.parse(await readFile(join(profile, "settings.json"), "utf8"))
            .nudgesEnabled,
      )
      .toBe(true);
    const position = await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows()
        .find((win) => win.isAlwaysOnTop())!
        .getPosition(),
    );
    await page.screenshot({ path: "/private/tmp/miau-console.png" });
    await cat.screenshot({ path: "/private/tmp/miau-cat.png" });
    await app.close();
    app = await launch();
    const reopened = await app.firstWindow();
    await expect(reopened.getByRole("switch")).toHaveAttribute(
      "aria-checked",
      "true",
    );
    await expect
      .poll(async () =>
        app.evaluate(({ BrowserWindow }) =>
          BrowserWindow.getAllWindows()
            .find((win) => win.isAlwaysOnTop())
            ?.getPosition(),
        ),
      )
      .toEqual(position);
  } finally {
    await app.close();
    await rm(profile, { recursive: true, force: true });
  }
});
