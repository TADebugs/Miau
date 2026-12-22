import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import {
  mkdtemp,
  readFile,
  writeFile,
  rm,
  stat,
  mkdir,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { CONFIG } from "../src/shared/config";
const mocks = vi.hoisted(() => ({ available: true, encryptFailure: false }));
vi.mock("electron", () => ({
  safeStorage: {
    isEncryptionAvailable: () => mocks.available,
    encryptString: (value: string) => {
      if (mocks.encryptFailure) throw new Error("encryption failed");
      const iv = randomBytes(16);
      const cipher = createCipheriv("aes-256-cbc", Buffer.alloc(32, 17), iv);
      return Buffer.concat([iv, cipher.update(value, "utf8"), cipher.final()]);
    },
    decryptString: (value: Buffer) => {
      const cipher = createDecipheriv(
        "aes-256-cbc",
        Buffer.alloc(32, 17),
        value.subarray(0, 16),
      );
      return Buffer.concat([
        cipher.update(value.subarray(16)),
        cipher.final(),
      ]).toString("utf8");
    },
  },
}));
import { createSetupService } from "../src/main/setup/service";
let directory: string;
let fetchMock: ReturnType<typeof vi.fn>;
const fakeKey = () => `sk-ant-${randomBytes(30).toString("hex")}`;
beforeEach(async () => {
  directory = await mkdtemp(join(tmpdir(), "miau-setup-"));
  mocks.available = true;
  mocks.encryptFailure = false;
  fetchMock = vi.fn();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(async () => {
  vi.unstubAllGlobals();
  await rm(directory, { recursive: true, force: true });
});
describe("provider setup", () => {
  it("status defaults to none and never contacts any provider", async () => {
    expect(await createSetupService(directory).status()).toMatchObject({
      provider: "none",
      key: { hasKey: false },
      storageError: false,
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("fails closed without encryption and writes no plaintext fallback", async () => {
    mocks.available = false;
    const value = await createSetupService(directory).command({
      type: "save-key",
      key: fakeKey(),
    });
    expect(value).toMatchObject({ ok: false, error: "encryption-unavailable" });
    await expect(
      readFile(join(directory, CONFIG.keyFile)),
    ).rejects.toMatchObject({ code: "ENOENT" });
  });
  it("persists ciphertext with restrictive mode and only returns derived metadata", async () => {
    const key = fakeKey();
    const service = createSetupService(directory);
    const result = await service.command({ type: "save-key", key });
    expect(result).toMatchObject({
      ok: true,
      state: { key: { hasKey: true, last4: key.slice(-4), verified: false } },
    });
    expect(JSON.stringify(result)).not.toContain(key);
    expect(
      (await readFile(join(directory, CONFIG.keyFile))).includes(
        Buffer.from(key),
      ),
    ).toBe(false);
    expect((await stat(join(directory, CONFIG.keyFile))).mode & 0o777).toBe(
      0o600,
    );
    expect((await createSetupService(directory).status()).key.last4).toBe(
      key.slice(-4),
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("verifies explicitly using models GET without returning credentials", async () => {
    const key = fakeKey();
    const service = createSetupService(directory);
    await service.command({ type: "save-key", key });
    fetchMock.mockResolvedValue(new Response("{}", { status: 200 }));
    const result = await service.command({ type: "verify-key" });
    expect(result).toMatchObject({
      ok: true,
      state: { key: { verified: true } },
    });
    expect(fetchMock).toHaveBeenCalledWith(
      CONFIG.anthropicModelsUrl,
      expect.objectContaining({
        method: "GET",
        redirect: "error",
        headers: {
          "x-api-key": key,
          "anthropic-version": CONFIG.anthropicVersion,
        },
      }),
    );
    expect(JSON.stringify(result)).not.toContain(key);
    expect(
      result.state.activity.every(
        (event) =>
          Object.keys(event).sort().join(",") === "id,kind,ok,timestamp",
      ),
    ).toBe(true);
  });
  it.each([
    [401, "invalid-key"],
    [403, "invalid-key"],
    [429, "rate-limited"],
    [500, "provider-error"],
    [202, "provider-error"],
  ])("redacts hostile error body for %s", async (status, error) => {
    const key = fakeKey();
    const service = createSetupService(directory);
    await service.command({ type: "save-key", key });
    fetchMock.mockResolvedValue(
      new Response(`hostile ${key}`, { status: Number(status) }),
    );
    const result = await service.command({ type: "verify-key" });
    expect(result).toMatchObject({ ok: false, error });
    expect(JSON.stringify(result)).not.toContain(key);
    expect(JSON.stringify(result)).not.toContain("hostile");
  });
  it("sanitizes network exceptions", async () => {
    const service = createSetupService(directory);
    const key = fakeKey();
    await service.command({ type: "save-key", key });
    fetchMock.mockRejectedValue(new Error(key));
    const result = await service.command({ type: "verify-key" });
    expect(result).toMatchObject({ error: "network-error" });
    expect(JSON.stringify(result)).not.toContain(key);
  });
  it("rejects malformed commands before effects", async () => {
    const service = createSetupService(directory);
    for (const command of [
      null,
      [],
      {},
      { type: "save-key", key: fakeKey(), extra: true },
      { type: "save-key", key: "sk-ant- hi" },
      { type: "delete-key", key: fakeKey() },
      { type: "select-provider", provider: "other" },
      { type: "save-key", key: `sk-ant-${"x".repeat(CONFIG.apiKeyMaxChars)}` },
    ]) {
      expect(await service.command(command)).toMatchObject({
        ok: false,
        error: "invalid-input",
      });
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("reports corrupt files safely", async () => {
    await writeFile(join(directory, CONFIG.keyFile), randomBytes(7));
    await writeFile(join(directory, CONFIG.setupFile), "{");
    expect(await createSetupService(directory).status()).toMatchObject({
      storageError: true,
      provider: "none",
      key: { hasKey: true, last4: "" },
    });
  });
  it("serializes save, verify, delete, and status", async () => {
    const service = createSetupService(directory);
    fetchMock.mockResolvedValue(new Response("{}"));
    const saved = service.command({ type: "save-key", key: fakeKey() });
    const verified = service.command({ type: "verify-key" });
    const deleted = service.command({ type: "delete-key" });
    const status = service.status();
    expect(await saved).toMatchObject({ ok: true });
    expect(await verified).toMatchObject({
      ok: true,
      state: { key: { verified: true } },
    });
    expect(await deleted).toMatchObject({ ok: true });
    expect((await status).key).toEqual({
      hasKey: false,
      last4: "",
      verified: false,
    });
  });
  it("preserves the old key when encryption fails on replacement", async () => {
    const service = createSetupService(directory);
    const key = fakeKey();
    await service.command({ type: "save-key", key });
    const prior = await readFile(join(directory, CONFIG.keyFile));
    mocks.available = false;
    expect(
      await service.command({ type: "save-key", key: fakeKey() }),
    ).toMatchObject({ error: "encryption-unavailable" });
    expect(await readFile(join(directory, CONFIG.keyFile))).toEqual(prior);
  });
  it("preserves ciphertext on a failed replacement and reports storage failure", async () => {
    const service = createSetupService(directory);
    const key = fakeKey();
    await service.command({ type: "save-key", key });
    const prior = await readFile(join(directory, CONFIG.keyFile));
    mocks.encryptFailure = true;
    expect(
      await service.command({ type: "save-key", key: fakeKey() }),
    ).toMatchObject({
      error: "storage-error",
      state: { storageError: true, key: { last4: key.slice(-4) } },
    });
    expect(await readFile(join(directory, CONFIG.keyFile))).toEqual(prior);
  });
  it("keeps activity ephemeral and bounded and does not verify without a key", async () => {
    const service = createSetupService(directory);
    expect(await service.command({ type: "verify-key" })).toMatchObject({
      error: "no-key",
    });
    for (let i = 0; i < CONFIG.activityLimit + 2; i++)
      await service.command({ type: "delete-key" });
    expect((await service.status()).activity).toHaveLength(
      CONFIG.activityLimit,
    );
    expect((await createSetupService(directory).status()).activity).toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("persists selection without implicitly calling the network", async () => {
    const service = createSetupService(directory);
    expect(
      await service.command({ type: "select-provider", provider: "ollama" }),
    ).toMatchObject({ ok: true });
    expect((await createSetupService(directory).status()).provider).toBe(
      "ollama",
    );
    expect(fetchMock).not.toHaveBeenCalled();
  });
  it("bounds and validates explicit local model detection", async () => {
    const service = createSetupService(directory);
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ models: [{ name: "llama3:latest" }] })),
    );
    expect(await service.command({ type: "detect-local" })).toMatchObject({
      ok: true,
      state: { local: { status: "available", models: ["llama3:latest"] } },
    });
    expect(fetchMock).toHaveBeenCalledWith(
      `${CONFIG.ollamaUrl}/api/tags`,
      expect.objectContaining({ redirect: "error", method: "GET" }),
    );
    for (const body of [
      JSON.stringify({ models: [{ name: fakeKey() }] }),
      JSON.stringify({ models: [{ name: "bad\nname" }] }),
      "x".repeat(CONFIG.providerResponseMaxBytes + 1),
    ]) {
      fetchMock.mockResolvedValueOnce(new Response(body));
      expect(await service.command({ type: "detect-local" })).toMatchObject({
        error: "local-unavailable",
        state: { local: { models: [] } },
      });
    }
  });
  it("reports a write failure and keeps command queue usable", async () => {
    await mkdir(join(directory, CONFIG.setupFile));
    const service = createSetupService(directory);
    expect(
      await service.command({ type: "select-provider", provider: "anthropic" }),
    ).toMatchObject({ error: "storage-error", state: { storageError: true } });
    expect(await service.command({ type: "delete-key" })).toMatchObject({
      ok: true,
    });
  });
});

describe("unreadable saved-key recovery", () => {
  it.each(["corrupt", "locked"])(
    "keeps %s ciphertext visible and deletable",
    async (mode) => {
      const service = createSetupService(directory);
      const key = fakeKey();
      await service.command({ type: "save-key", key });
      if (mode === "corrupt")
        await writeFile(join(directory, CONFIG.keyFile), randomBytes(7));
      else mocks.available = false;
      const state = await service.status();
      expect(state).toMatchObject({
        storageError: true,
        key: { hasKey: true, last4: "", verified: false },
      });
      expect(JSON.stringify(state)).not.toContain(key);
      expect(await service.command({ type: "delete-key" })).toMatchObject({
        ok: true,
        state: {
          storageError: false,
          key: { hasKey: false, last4: "", verified: false },
        },
      });
      await expect(
        readFile(join(directory, CONFIG.keyFile)),
      ).rejects.toMatchObject({ code: "ENOENT" });
    },
  );
});
