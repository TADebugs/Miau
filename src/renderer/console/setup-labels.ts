import type { SetupError, SetupEventKind } from "../../shared/setup";

export const errors: Record<SetupError, string> = {
  "invalid-input": "Check your entry and try again.",
  "encryption-unavailable":
    "Secure storage is unavailable. Your key cannot be saved.",
  "storage-error": "Your changes could not be saved on this Mac.",
  "no-key": "Save an Anthropic key before verifying it.",
  "invalid-key": "Anthropic did not accept this key. Check it and try again.",
  "rate-limited": "Anthropic is limiting requests. Try again later.",
  "network-error":
    "The connection failed. Check your connection and try again.",
  "provider-error":
    "The provider could not complete this check. Try again later.",
  "local-unavailable":
    "Ollama is not available. Start it yourself, then check again.",
};
export const events: Record<SetupEventKind, string> = {
  "provider-selected": "Provider preference saved",
  "key-saved": "Key saved securely",
  "key-verified": "Key verified",
  "key-deleted": "Key deleted",
  "local-checked": "Local provider checked",
};
