import { useEffect, useRef, useState } from "react";
import { CONFIG } from "../../shared/config";
import type {
  AdviceProvider,
  SetupCommand,
  SetupState,
} from "../../shared/setup";
import "./provider-setup.css";
import { errors, events } from "./setup-labels";

export function ProviderSetup() {
  const [state, setState] = useState<SetupState | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const mounted = useRef(false);
  const busy = useRef(false);
  const keyInput = useRef<HTMLInputElement>(null);
  useEffect(() => {
    mounted.current = true;
    let active = true;
    window.api
      .setupStatus()
      .then((next) => {
        if (active) setState(next);
      })
      .catch(() => {
        if (active)
          setError(
            "Advice settings could not be loaded. Reopen this window to try again.",
          );
      });
    return () => {
      active = false;
      mounted.current = false;
      if (keyInput.current) keyInput.current.value = "";
    };
  }, []);
  const run = async (command: SetupCommand) => {
    if (busy.current) return;
    busy.current = true;
    setPending(true);
    setError("");
    try {
      const result = await window.api.setupCommand(command);
      if (!mounted.current) return;
      setState(result.state);
      if (!result.ok) setError(errors[result.error]);
    } catch {
      if (mounted.current)
        setError("This change could not be completed. Please try again.");
    } finally {
      busy.current = false;
      if (mounted.current) setPending(false);
    }
  };
  return (
    <details className="provider-setup">
      <summary>
        Advice setup <span>Optional</span>
      </summary>
      <div className="setup-content" aria-busy={pending}>
        <p className="setup-note">
          Your cat works without a provider. No screen is captured here; the
          advice flow is not connected yet.
        </p>
        {!state && !error && <p role="status">Loading advice settings…</p>}
        {state && (
          <>
            <label className="setup-label" htmlFor="advice-provider">
              Provider preference
            </label>
            <select
              id="advice-provider"
              disabled={pending}
              value={state.provider}
              onChange={(event) => {
                if (keyInput.current) keyInput.current.value = "";
                void run({
                  type: "select-provider",
                  provider: event.target.value as AdviceProvider,
                });
              }}
            >
              <option value="none">Companion only</option>
              <option value="ollama">Ollama · local</option>
              <option value="anthropic">Anthropic · cloud</option>
            </select>
            {state.provider === "ollama" && (
              <section className="setup-provider" aria-label="Ollama setup">
                <p>
                  Miau checks Ollama on this Mac only when you ask. It will not
                  install or start it.
                </p>
                <button
                  className="pill-button"
                  disabled={pending}
                  onClick={() => void run({ type: "detect-local" })}
                >
                  Detect Ollama
                </button>
                <p role="status">
                  {state.local.status === "unchecked"
                    ? "Not checked yet."
                    : state.local.status === "available"
                      ? "Ollama is available."
                      : "Ollama is unavailable."}
                </p>
                {state.local.status === "available" && (
                  <>
                    <p>
                      Detected models (vision support has not been validated):
                    </p>
                    {state.local.models.length ? (
                      <ul>
                        {state.local.models.map((model, index) => (
                          <li key={`${index}-${model}`}>{model}</li>
                        ))}
                      </ul>
                    ) : (
                      <p>No installed models were found.</p>
                    )}
                  </>
                )}
              </section>
            )}
            {state.provider === "anthropic" && (
              <section className="setup-provider" aria-label="Anthropic setup">
                <p>
                  Keys are encrypted on this Mac. Saving a key does not contact
                  Anthropic.
                </p>
                {!state.encryptionAvailable && (
                  <p className="setup-warning">
                    Secure storage is unavailable. Saving keys is disabled; no
                    plaintext fallback is used.
                  </p>
                )}
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    const key = keyInput.current?.value ?? "";
                    if (keyInput.current) keyInput.current.value = "";
                    if (!state.encryptionAvailable || busy.current) return;
                    void run({ type: "save-key", key });
                  }}
                >
                  <label className="setup-label" htmlFor="anthropic-key">
                    Anthropic API key
                  </label>
                  <input
                    ref={keyInput}
                    id="anthropic-key"
                    name="anthropic-key"
                    type="password"
                    autoComplete="off"
                    spellCheck={false}
                    autoCapitalize="none"
                    required
                    minLength={CONFIG.apiKeyMinChars}
                    maxLength={CONFIG.apiKeyMaxChars}
                    disabled={pending || !state.encryptionAvailable}
                    placeholder="Paste your key"
                  />
                  <div className="setup-actions">
                    <button
                      className="pill-button"
                      type="submit"
                      disabled={pending || !state.encryptionAvailable}
                    >
                      Save encrypted key
                    </button>
                  </div>
                </form>
                <p role="status">
                  {state.key.hasKey
                    ? state.key.last4
                      ? `Saved key ending in ${state.key.last4} · ${state.key.verified ? "Verified" : "Not verified"}`
                      : "Saved key is locked or unreadable. You can delete it."
                    : "No key saved."}
                </p>
                <div className="setup-actions">
                  <button
                    className="pill-button"
                    disabled={
                      pending ||
                      !state.key.hasKey ||
                      !state.encryptionAvailable ||
                      !state.key.last4
                    }
                    onClick={() => void run({ type: "verify-key" })}
                  >
                    Verify key
                  </button>
                  <button
                    className="text-button"
                    disabled={pending || !state.key.hasKey}
                    onClick={() => void run({ type: "delete-key" })}
                  >
                    Delete saved key
                  </button>
                </div>
                <p>
                  Verify contacts Anthropic’s models endpoint using your saved
                  key. It does not generate advice or send a screenshot.
                </p>
              </section>
            )}
            {state.storageError && (
              <p className="setup-warning">
                Some saved settings could not be read or written. Check the
                result before closing Miau.
              </p>
            )}
            {state.activity.length > 0 && (
              <details className="setup-activity">
                <summary>Recent setup activity</summary>
                <p>Kept only for this session.</p>
                <ul>
                  {state.activity.map((event) => (
                    <li key={event.id}>
                      {event.ok
                        ? events[event.kind]
                        : "Setup check or change failed"}
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </>
        )}
        {pending && <p role="status">Working…</p>}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
      </div>
    </details>
  );
}
