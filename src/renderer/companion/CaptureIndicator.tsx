import { useEffect, useState } from "react";
import type { CaptureState } from "../../shared/capture";
import "./capture-indicator.css";
export function CaptureIndicator() {
  const [state, setState] = useState<CaptureState | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let active = true;
    const unsubscribe = window.api.subscribeCapture((next) => {
      if (active) setState(next);
    });
    window.api
      .captureStatus()
      .then((next) => {
        if (active) setState(next);
      })
      .catch(() => {
        if (active) setError(true);
      });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);
  const visible = state?.phase === "preparing" || state?.phase === "capturing";
  useEffect(() => {
    if (!visible || !state?.indicatorToken) return;
    let active = true;
    let first = 0;
    let second = 0;
    const token = state.indicatorToken;
    const paint = () => {
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
      if (document.visibilityState !== "visible") return;
      first = requestAnimationFrame(() => {
        second = requestAnimationFrame(() => {
          if (!active || document.visibilityState !== "visible") return;
          window.api.captureReady(token).catch(() => {
            if (active) setError(true);
          });
        });
      });
    };
    paint();
    document.addEventListener("visibilitychange", paint);
    return () => {
      active = false;
      cancelAnimationFrame(first);
      cancelAnimationFrame(second);
      document.removeEventListener("visibilitychange", paint);
    };
  }, [visible, state?.indicatorToken]);
  if (!visible) return null;
  return (
    <aside
      className="capture-indicator"
      aria-label="Capture active"
      onPointerEnter={() => {
        window.api.hitTest(true).catch(() => setError(true));
      }}
      onPointerLeave={() => {
        window.api.hitTest(false).catch(() => setError(true));
      }}
    >
      <strong role="status">● Capture active</strong>
      <button
        onClick={() => {
          window.api
            .captureCommand({ type: "cancel" })
            .then((result) => {
              setState(result.state);
              setError(!result.ok);
            })
            .catch(() => setError(true));
        }}
      >
        Cancel capture
      </button>
      {error && <span role="alert">Use console to disable.</span>}
    </aside>
  );
}
