import { test, expect, _electron as electron } from "@playwright/test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
test("capture requires session consent and rejects unsafe IPC without native prompts", async () => {
  const profile = await mkdtemp(join(tmpdir(), "miau-capture-e2e-"));
  const app = await electron.launch({
    args: [".", "--user-data-dir=" + profile],
  });
  try {
    const page = await app.firstWindow();
    await expect.poll(() => app.windows().length).toBe(2);
    const cat = app.windows().find((win) => win.url().includes("companion"))!;
    const initial = await page.evaluate(() => window.api.captureStatus());
    expect(initial.enabled).toBe(false);
    expect(initial.consented).toBe(false);
    expect(initial.phase).toBe("idle");
    expect(initial.windows).toEqual([]);
    await page.locator(".capture-controls > summary").click();
    await page
      .getByRole("button", { name: "Enable window capture", exact: true })
      .click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await page.getByRole("button", { name: "Not now", exact: true }).click();
    expect(
      (await page.evaluate(() => window.api.captureStatus())).enabled,
    ).toBe(false);
    await page
      .getByRole("button", { name: "Enable window capture", exact: true })
      .click();
    await page
      .getByRole("button", { name: "I agree — enable this session" })
      .click();
    await expect(
      page.getByRole("button", { name: "Disable capture", exact: true }),
    ).toBeVisible();
    const enabled = await page.evaluate(() => window.api.captureStatus());
    expect(enabled.enabled).toBe(true);
    expect(enabled.phase).toBe("idle");
    expect(enabled.windows).toEqual([]);
    await page
      .getByRole("button", { name: "Disable capture", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Enable window capture", exact: true }),
    ).toBeVisible();
    const invalid = await page.evaluate(() =>
      window.api.captureCommand({ type: "enable", consentVersion: -1 }),
    );
    expect(invalid.ok).toBe(false);
    const unknown = await page.evaluate(() =>
      window.api.captureCommand({ type: "unknown" } as never),
    );
    expect(unknown.ok).toBe(false);
    const disabled = await page.evaluate(() =>
      window.api.captureCommand({ type: "capture", id: "nonexistent" }),
    );
    expect(disabled.ok).toBe(false);
    await expect(
      cat.evaluate(() =>
        window.api.captureCommand({ type: "enable", consentVersion: 1 }),
      ),
    ).rejects.toThrow("Forbidden sender");
    expect(
      (await page.evaluate(() => window.api.captureStatus())).enabled,
    ).toBe(false);
  } finally {
    await app.close();
    await rm(profile, { recursive: true, force: true });
  }
});

test("indicator renders and acknowledges only in companion without a native capture", async () => {
  const profile = await mkdtemp(join(tmpdir(), "miau-indicator-e2e-"));
  const app = await electron.launch({
    args: [".", "--user-data-dir=" + profile],
  });
  try {
    await expect.poll(() => app.windows().length).toBe(2);
    const consolePage = await app.firstWindow();
    const cat = app.windows().find((win) => win.url().includes("companion"))!;
    const token = "11111111-1111-4111-8111-111111111111";
    await expect(
      consolePage.evaluate((token) => window.api.captureReady(token), token),
    ).rejects.toThrow("Forbidden sender");
    // Isolated UI-only fixture: no service capture call, native helper, or OS permission.
    await app.evaluate(({ ipcMain, BrowserWindow }, token) => {
      ipcMain.removeHandler("miau:capture-ready");
      ipcMain.handle("miau:capture-ready", (_event, value) => {
        (
          globalThis as typeof globalThis & { indicatorAck?: string }
        ).indicatorAck = value;
      });
      const companion = BrowserWindow.getAllWindows().find((win) =>
        win.webContents.getURL().includes("companion"),
      )!;
      companion.webContents.send("miau:capture-changed", {
        enabled: true,
        consented: true,
        paused: false,
        snoozedUntil: 0,
        permission: "granted",
        phase: "preparing",
        indicatorToken: token,
        windows: [],
        blocklist: [],
        lastResult: null,
      });
    }, token);
    await expect(
      cat.getByRole("complementary", { name: "Capture active" }),
    ).toBeVisible();
    await expect
      .poll(() =>
        app.evaluate(
          () =>
            (globalThis as typeof globalThis & { indicatorAck?: string })
              .indicatorAck,
        ),
      )
      .toBe(token);
    await cat.getByRole("button", { name: "Cancel capture" }).click();
    await expect(
      cat.getByRole("complementary", { name: "Capture active" }),
    ).toHaveCount(0);
    expect(
      (await consolePage.evaluate(() => window.api.captureStatus())).enabled,
    ).toBe(false);
  } finally {
    await app.close();
    await rm(profile, { recursive: true, force: true });
  }
});
