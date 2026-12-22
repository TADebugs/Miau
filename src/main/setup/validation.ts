import { CONFIG } from "../../shared/config";
import type { SetupCommand } from "../../shared/setup";
export function validKey(key: unknown): key is string {
  return (
    typeof key === "string" &&
    key.length >= CONFIG.apiKeyMinChars &&
    key.length <= CONFIG.apiKeyMaxChars &&
    key.startsWith("sk-ant-") &&
    /^[!-~]+$/.test(key)
  );
}
export function validate(value: unknown): value is SetupCommand {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const v = value as Record<string, unknown>;
  const keys = Object.keys(v).sort().join(",");
  switch (v.type) {
    case "select-provider":
      return (
        keys === "provider,type" &&
        ["none", "ollama", "anthropic"].includes(String(v.provider)) &&
        typeof v.provider === "string"
      );
    case "save-key":
      return keys === "key,type" && validKey(v.key);
    case "verify-key":
    case "delete-key":
    case "detect-local":
      return keys === "type";
    default:
      return false;
  }
}
