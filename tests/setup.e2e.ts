import { test, expect, _electron as electron } from "@playwright/test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
test("provider setup stays optional, validates inputs, and persists without cloud calls", async () => {
  const profile = await mkdtemp(join(tmpdir(), "miau-setup-e2e-"));
  const launch = () =>
    electron.launch({ args: [".", "--user-data-dir=" + profile] });
  let app = await launch();
  try {
    const page = await app.firstWindow();
    await expect(
      page.getByRole("heading", { name: "Your quiet desk companion." }),
    ).toBeVisible();
    await expect.poll(async () => app.windows().length).toBe(2);
    const cat = app.windows().find((win) => win.url().includes("companion"))!;
    await expect(cat.evaluate(() => window.api.setupStatus())).rejects.toThrow(
      "Forbidden sender",
    );
    const initial = await page.evaluate(() => window.api.setupStatus());
    expect(initial.provider).toBe("none");
    expect(initial.key.hasKey).toBe(false);
    await page.locator(".provider-setup > summary").click();
    await page.getByLabel("Provider preference").selectOption("anthropic");
    await expect(page.getByLabel("Anthropic API key")).toHaveAttribute(
      "type",
      "password",
    );
    const invalid = await page.evaluate(() =>
      window.api.setupCommand({ type: "save-key", key: "invalid" }),
    );
    expect(invalid.ok).toBe(false);
    if (!invalid.ok) expect(invalid.error).toBe("invalid-input");
    const unknown = await page.evaluate(() =>
      window.api.setupCommand({ type: "capture" } as never),
    );
    expect(unknown.ok).toBe(false);
    await app.evaluate(() => {
      globalThis.fetch = async () => {
        throw new Error("Provider error detail must not reach renderer");
      };
    });
    const verify = await page.evaluate(() =>
      window.api.setupCommand({ type: "verify-key" }),
    );
    expect(verify.ok).toBe(false);
    if (!verify.ok) expect(verify.error).toBe("no-key");
    await page.getByLabel("Provider preference").selectOption("ollama");
    await expect(page.getByLabel("Provider preference")).toHaveValue("ollama");
    await expect(
      page.getByRole("button", { name: "Detect Ollama" }),
    ).toBeEnabled();
    await page.getByRole("button", { name: "Detect Ollama" }).click();
    await expect(
      page.getByText("Ollama is unavailable.", { exact: true }),
    ).toBeVisible();
    expect(
      (await page.locator("body").innerText()).includes(
        "Provider error detail",
      ),
    ).toBe(false);
    await page.getByLabel("Provider preference").selectOption("anthropic");
    await expect(page.getByLabel("Anthropic API key")).toBeVisible();
    await app.evaluate(({ safeStorage }) => {
      safeStorage.isEncryptionAvailable = () => false;
    });
    await page.reload();
    await page.locator(".provider-setup > summary").click();
    await expect(
      page.getByRole("button", { name: "Save encrypted key" }),
    ).toBeDisabled();
    await expect(
      page.getByText("Secure storage is unavailable.", { exact: false }),
    ).toBeVisible();
    await page.screenshot({ path: "/private/tmp/miau-provider-setup.png" });
    await app.close();
    app = await launch();
    const reopened = await app.firstWindow();
    await reopened.locator(".provider-setup > summary").click();
    await expect(reopened.getByLabel("Provider preference")).toHaveValue(
      "anthropic",
    );
  } finally {
    await app.close();
    await rm(profile, { recursive: true, force: true });
  }
});
