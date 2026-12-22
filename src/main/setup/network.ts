import { CONFIG } from "../../shared/config";
import type { SetupError } from "../../shared/setup";
export async function verifyKey(key: string): Promise<SetupError | undefined> {
  try {
    const response = await fetch(CONFIG.anthropicModelsUrl, {
      method: "GET",
      redirect: "error",
      signal: AbortSignal.timeout(CONFIG.providerTimeoutMs),
      headers: {
        "x-api-key": key,
        "anthropic-version": CONFIG.anthropicVersion,
      },
    });
    await response.body?.cancel();
    if (response.status === 401 || response.status === 403)
      return "invalid-key";
    if (response.status === 429) return "rate-limited";
    return response.status === 200 ? undefined : "provider-error";
  } catch {
    return "network-error";
  }
}
export async function detectLocal(): Promise<string[] | undefined> {
  try {
    const response = await fetch(`${CONFIG.ollamaUrl}/api/tags`, {
      method: "GET",
      redirect: "error",
      signal: AbortSignal.timeout(CONFIG.ollamaTimeoutMs),
    });
    if (!response.ok || !response.body) {
      await response.body?.cancel();
      return undefined;
    }
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let length = 0;
    try {
      while (true) {
        const item = await reader.read();
        if (item.done) break;
        length += item.value.byteLength;
        if (length > CONFIG.providerResponseMaxBytes) {
          await reader.cancel();
          return undefined;
        }
        chunks.push(item.value);
      }
    } finally {
      reader.releaseLock();
    }
    const result: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    if (
      !result ||
      typeof result !== "object" ||
      !Array.isArray((result as { models?: unknown }).models)
    )
      return undefined;
    const models = (result as { models: unknown[] }).models;
    const names: string[] = [];
    for (const model of models) {
      if (!model || typeof model !== "object") return undefined;
      const name = (model as { name?: unknown }).name;
      if (
        typeof name !== "string" ||
        !name.length ||
        name.length > CONFIG.modelNameMaxChars ||
        !/^[a-zA-Z0-9][a-zA-Z0-9._:/-]*$/.test(name) ||
        /sk-|key|token|secret/i.test(name)
      )
        return undefined;
      if (names.length < CONFIG.modelListMaxItems) names.push(name);
    }
    return names;
  } catch {
    return undefined;
  }
}
