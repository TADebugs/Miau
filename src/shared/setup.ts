export type AdviceProvider = "none" | "ollama" | "anthropic";
export type SetupError =
  | "invalid-input"
  | "encryption-unavailable"
  | "storage-error"
  | "no-key"
  | "invalid-key"
  | "rate-limited"
  | "network-error"
  | "provider-error"
  | "local-unavailable";
export type SetupCommand =
  | { type: "select-provider"; provider: AdviceProvider }
  | { type: "save-key"; key: string }
  | { type: "verify-key" }
  | { type: "delete-key" }
  | { type: "detect-local" };
export type SetupEventKind =
  | "provider-selected"
  | "key-saved"
  | "key-verified"
  | "key-deleted"
  | "local-checked";
export interface SetupEvent {
  id: number;
  timestamp: number;
  kind: SetupEventKind;
  ok: boolean;
}
export interface SetupState {
  provider: AdviceProvider;
  encryptionAvailable: boolean;
  key: { hasKey: boolean; last4: string; verified: boolean };
  local: {
    status: "unchecked" | "available" | "unavailable";
    models: string[];
  };
  storageError: boolean;
  activity: SetupEvent[];
}
export type SetupResult =
  | { ok: true; state: SetupState }
  | { ok: false; error: SetupError; state: SetupState };
