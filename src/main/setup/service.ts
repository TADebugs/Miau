import { safeStorage } from "electron";
import { mkdir, readFile, writeFile, rename, unlink } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { CONFIG } from "../../shared/config";
import type {
  SetupState,
  SetupResult,
  SetupError,
  SetupEventKind,
  SetupCommand,
} from "../../shared/setup";
import { validate, validKey } from "./validation";
import { detectLocal, verifyKey } from "./network";

function missing(error: unknown): boolean {
  return (error as NodeJS.ErrnoException)?.code === "ENOENT";
}
export function createSetupService(directory: string) {
  let queue: Promise<unknown> = Promise.resolve();
  let verified = false;
  let eventId = 0;
  let local: SetupState["local"] = { status: "unchecked", models: [] };
  const activity: SetupState["activity"] = [];
  function serial<T>(job: () => Promise<T>): Promise<T> {
    const result = queue.then(job);
    queue = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }
  function available(): boolean {
    try {
      return safeStorage.isEncryptionAvailable();
    } catch {
      return false;
    }
  }
  async function key(): Promise<string | undefined> {
    let encrypted: Buffer;
    try {
      encrypted = await readFile(join(directory, CONFIG.keyFile));
    } catch (error) {
      if (missing(error)) return undefined;
      throw error;
    }
    if (!available()) throw new Error("encryption-unavailable");
    const value = safeStorage.decryptString(encrypted);
    if (!validKey(value)) throw new Error("invalid-stored-key");
    return value;
  }
  async function snapshot(): Promise<SetupState> {
    const state: SetupState = {
      provider: "none",
      encryptionAvailable: available(),
      key: { hasKey: false, last4: "", verified: false },
      local: { ...local, models: [...local.models] },
      storageError: false,
      activity: activity.map((event) => ({ ...event })),
    };
    try {
      const data: unknown = JSON.parse(
        await readFile(join(directory, CONFIG.setupFile), "utf8"),
      );
      if (!validate(data) || data.type !== "select-provider")
        throw new Error("invalid-settings");
      state.provider = data.provider;
    } catch (error) {
      if (!missing(error)) state.storageError = true;
    }
    try {
      const saved = await key();
      if (saved)
        state.key = {
          hasKey: true,
          last4: saved.slice(-CONFIG.keyLastChars),
          verified,
        };
    } catch {
      // ENOENT returns undefined above; unreadable or locked ciphertext still exists.
      state.key = { hasKey: true, last4: "", verified: false };
      state.storageError = true;
    }
    return state;
  }
  async function atomic(name: string, data: string | Buffer): Promise<void> {
    await mkdir(directory, { recursive: true });
    const temporary = join(directory, `${name}.${randomUUID()}.tmp`);
    try {
      await writeFile(temporary, data, {
        mode: CONFIG.privateFileMode,
        flag: "wx",
      });
      await rename(temporary, join(directory, name));
    } catch (failure) {
      try {
        await unlink(temporary);
      } catch (cleanupError) {
        if (!missing(cleanupError)) throw new Error("storage-cleanup-failed");
      }
      throw failure;
    }
  }
  function event(kind: SetupEventKind, ok: boolean) {
    activity.push({ id: ++eventId, timestamp: Date.now(), kind, ok });
    if (activity.length > CONFIG.activityLimit) activity.shift();
  }
  async function execute(
    command: SetupCommand,
  ): Promise<SetupError | undefined> {
    switch (command.type) {
      case "select-provider":
        await atomic(CONFIG.setupFile, JSON.stringify(command));
        return;
      case "save-key":
        if (!available()) return "encryption-unavailable";
        await atomic(CONFIG.keyFile, safeStorage.encryptString(command.key));
        verified = false;
        return;
      case "delete-key":
        try {
          await unlink(join(directory, CONFIG.keyFile));
        } catch (error) {
          if (!missing(error)) throw error;
        }
        verified = false;
        return;
      case "verify-key": {
        if (!available()) return "encryption-unavailable";
        const saved = await key();
        if (!saved) return "no-key";
        const error = await verifyKey(saved);
        verified = !error;
        return error;
      }
      case "detect-local": {
        const models = await detectLocal();
        local = {
          status: models ? "available" : "unavailable",
          models: models ?? [],
        };
        return models ? undefined : "local-unavailable";
      }
    }
  }
  return {
    status: () => serial(snapshot),
    command: (value: unknown): Promise<SetupResult> =>
      serial(async () => {
        if (!validate(value))
          return { ok: false, error: "invalid-input", state: await snapshot() };
        let error: SetupError | undefined;
        try {
          error = await execute(value);
        } catch {
          error = "storage-error";
        }
        const kinds: Record<SetupCommand["type"], SetupEventKind> = {
          "save-key": "key-saved",
          "delete-key": "key-deleted",
          "verify-key": "key-verified",
          "select-provider": "provider-selected",
          "detect-local": "local-checked",
        };
        event(kinds[value.type], !error);
        const state = await snapshot();
        if (error === "storage-error") state.storageError = true;
        return error ? { ok: false, error, state } : { ok: true, state };
      }),
  };
}
