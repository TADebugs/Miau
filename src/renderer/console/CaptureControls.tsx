import { useEffect, useRef, useState } from "react";
import type { CaptureCommand, CaptureState } from "../../shared/capture";
import { CONFIG } from "../../shared/config";
import { captureLabels, consentParagraphs } from "./capture-labels";
import "./capture-controls.css";

export function CaptureControls() {
  const [state, setState] = useState<CaptureState | null>(null);
  const [selected, setSelected] = useState("");
  const [terms, setTerms] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const alive = useRef(false);
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    alive.current = true;
    let active = true;
    const update = (next: CaptureState) => {
      if (!active) return;
      setState(next);
      setSelected((id) =>
        next.windows.some((win) => win.id === id) ? id : "",
      );
    };
    const unsubscribe = window.api.subscribeCapture(update);
    window.api
      .captureStatus()
      .then((next) => {
        update(next);
        if (active) setTerms(next.blocklist.join("\n"));
      })
      .catch(() => {
        if (active) setError("Capture settings could not be loaded.");
      });
    return () => {
      active = false;
      alive.current = false;
      unsubscribe();
    };
  }, []);
  const run = async (command: CaptureCommand) => {
    setError("");
    setPending(true);
    try {
      const result = await window.api.captureCommand(command);
      if (!alive.current) return;
      setState(result.state);
      setSelected((id) =>
        result.state.windows.some((win) => win.id === id) ? id : "",
      );
      if (command.type === "blocklist" && result.ok)
        setTerms(result.state.blocklist.join("\n"));
      if (!result.ok) setError(captureLabels[result.reason]);
    } catch {
      if (alive.current)
        setError("The capture operation could not finish. Please try again.");
    } finally {
      if (alive.current) setPending(false);
    }
  };
  const busy = pending || (state?.phase ?? "idle") !== "idle";
  return (
    <details className="capture-controls">
      <summary>
        Window capture <span>Optional · session only</span>
      </summary>
      <p>
        Check one selected window. No network request or advice is generated;
        the test image stays in memory and is immediately discarded.
      </p>
      {!state && !error && <p role="status">Loading capture settings…</p>}
      {state && (
        <>
          <p role="status">
            Capture is {state.enabled ? "enabled for this session" : "off"}.
          </p>
          <div className="capture-actions">
            {state.enabled ? (
              <button
                className="pill-button"
                onClick={() => void run({ type: "disable" })}
              >
                Disable capture
              </button>
            ) : (
              <button
                className="pill-button"
                disabled={busy}
                onClick={() => dialog.current?.showModal()}
              >
                Enable window capture
              </button>
            )}
            {state.phase !== "idle" && (
              <button
                className="pill-button"
                onClick={() => void run({ type: "cancel" })}
              >
                Cancel capture
              </button>
            )}
            {state.enabled && (
              <button
                className="text-button"
                disabled={busy}
                onClick={() =>
                  void run({
                    type:
                      state.snoozedUntil > Date.now() ? "unsnooze" : "snooze",
                  })
                }
              >
                {state.snoozedUntil > Date.now()
                  ? "Resume capture now"
                  : "Snooze 15 minutes"}
              </button>
            )}
          </div>
          {state.enabled && (
            <>
              <p>Screen Recording permission: {state.permission}.</p>
              <button
                className="pill-button"
                disabled={busy || state.permission === "granted"}
                onClick={() => void run({ type: "permission" })}
              >
                Request Screen Recording permission
              </button>
              {state.permission === "denied" && (
                <p>
                  Open System Settings → Privacy &amp; Security → Screen
                  Recording (or Screen &amp; System Audio Recording), enable
                  Miau, then quit and reopen Miau manually.
                </p>
              )}
              <p>
                Permission and refreshing only prepare the window list. They do
                not capture an image.
              </p>
              <button
                className="pill-button"
                disabled={busy || state.permission !== "granted"}
                onClick={() => {
                  setSelected("");
                  void run({ type: "refresh" });
                }}
              >
                Refresh window list
              </button>
              <label htmlFor="capture-window">Window to check</label>
              <select
                id="capture-window"
                value={selected}
                disabled={busy}
                onChange={(event) => setSelected(event.target.value)}
              >
                <option value="">Choose a window</option>
                {state.windows.map((win) => (
                  <option key={win.id} value={win.id}>
                    {win.app} — {win.title}
                  </option>
                ))}
              </select>
              <button
                className="pill-button"
                disabled={
                  busy ||
                  !selected ||
                  state.permission !== "granted" ||
                  state.paused ||
                  state.snoozedUntil > Date.now()
                }
                onClick={() => void run({ type: "capture", id: selected })}
              >
                Check this window
              </button>
            </>
          )}
          <label htmlFor="capture-blocklist">
            Blocked words (one per line)
          </label>
          <p>
            Words match app names and window titles. Defaults are always
            retained. A blocklist cannot detect every sensitive image or detail.
          </p>
          <textarea
            id="capture-blocklist"
            rows={3}
            value={terms}
            disabled={busy}
            onChange={(event) => setTerms(event.target.value)}
          />
          <button
            className="text-button"
            disabled={busy}
            onClick={() =>
              void run({
                type: "blocklist",
                terms: terms
                  .split("\n")
                  .map((term) => term.trim())
                  .filter(Boolean),
              })
            }
          >
            Save blocklist
          </button>
          {state.lastResult && !error && (
            <p role="status">{captureLabels[state.lastResult]}</p>
          )}
        </>
      )}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <dialog
        ref={dialog}
        className="capture-consent"
        aria-labelledby="capture-consent-title"
      >
        <h2 id="capture-consent-title">Allow window capture this session?</h2>
        {consentParagraphs.map((text) => (
          <p key={text}>{text}</p>
        ))}
        <div className="capture-actions">
          <button
            className="pill-button"
            onClick={() => dialog.current?.close()}
          >
            Not now
          </button>
          <button
            className="pill-button"
            onClick={() => {
              dialog.current?.close();
              void run({
                type: "enable",
                consentVersion: CONFIG.captureConsentVersion,
              });
            }}
          >
            I agree — enable this session
          </button>
        </div>
      </dialog>
    </details>
  );
}
