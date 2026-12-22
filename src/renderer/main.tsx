import { CaptureControls } from "./console/CaptureControls";
import { CaptureIndicator } from "./companion/CaptureIndicator";
import { ProviderSetup } from "./console/ProviderSetup";
import { CONFIG } from "../shared/config";
import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import type { Action, Status } from "../shared/ipc";
import { Cat } from "./companion/Cat";
import "./style.css";
import "./companion/responsive.css";

const companion = new URLSearchParams(window.location.search).has("companion");
document.body.classList.toggle("companion-window", companion);
document.documentElement.classList.toggle("companion-window", companion);

function App() {
  const [status, setStatus] = useState<Status | null>(null);
  const [error, setError] = useState("");
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  const report = () => setError("Miau couldn't finish that. Please try again.");
  useEffect(() => {
    let active = true;
    const unsubscribe = window.api.subscribe((next) => {
      if (active) setStatus(next);
    });
    window.api
      .status()
      .then((next) => {
        if (active) setStatus(next);
      })
      .catch(() => {
        if (active) report();
      });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);
  const act = (action: Action) => {
    setError("");
    window.api.action(action).then(setStatus).catch(report);
  };
  const interactive = (value: boolean) => {
    window.api.hitTest(value).catch(report);
  };
  const onPointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { x: event.screenX, y: event.screenY, moved: false };
    window.api
      .drag({ phase: "start", screenX: event.screenX, screenY: event.screenY })
      .catch(report);
  };
  const onPointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    const current = drag.current;
    if (!current) return;
    if (
      Math.abs(event.screenX - current.x) +
        Math.abs(event.screenY - current.y) >
      CONFIG.dragThresholdPx
    )
      current.moved = true;
    if (current.moved)
      window.api
        .drag({ phase: "move", screenX: event.screenX, screenY: event.screenY })
        .catch(report);
  };
  const endDrag = (
    event: React.PointerEvent<HTMLButtonElement>,
    cancelled = false,
  ) => {
    const current = drag.current;
    if (!current) return;
    drag.current = null;
    window.api
      .drag({ phase: "end", screenX: event.screenX, screenY: event.screenY })
      .then(() => {
        if (!cancelled && !current.moved) act("pet");
      })
      .catch(report);
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
    if (!event.currentTarget.matches(":hover")) interactive(false);
  };
  if (companion)
    return (
      <main className="companion" aria-label="Miau desktop companion">
        <CaptureIndicator />
        {(status?.bubble || error) && (
          <button
            className="speech"
            onPointerEnter={() => interactive(true)}
            onPointerLeave={() => interactive(false)}
            onClick={() => {
              setError("");
              act("dismiss");
            }}
            aria-label="Dismiss message"
          >
            {error || status?.bubble}
          </button>
        )}
        <button
          className="cat-handle"
          aria-label="Pet Miau. Drag to move. Right-click to open controls."
          onPointerEnter={() => interactive(true)}
          onPointerLeave={() => {
            if (!drag.current) interactive(false);
          }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={(e) => endDrag(e)}
          onPointerCancel={(e) => endDrag(e, true)}
          onContextMenu={(e) => {
            e.preventDefault();
            act("console");
          }}
          onClick={(e) => {
            if (e.detail === 0) act("pet");
          }}
        >
          <Cat state={status?.state ?? "idle"} />
        </button>
      </main>
    );
  return (
    <main className="console">
      <header>
        <a className="wordmark" href="#home" aria-label="Miau home">
          miau<span>✳</span>
        </a>
        <span className="local-badge">
          <i /> YOUR DESKTOP COMPANION
        </span>
      </header>
      <section className="intro" id="home">
        <div>
          <p className="eyebrow">A LITTLE COMPANY</p>
          <h1>
            Your quiet
            <br />
            desk companion.
          </h1>
          <p className="lede">
            No scores. No demands.
            <br />
            Just a cat, sharing your corner of the day.
          </p>
        </div>
        <div className="portrait">
          <div className="portrait-orbit" />
          <Cat state={status?.state ?? "idle"} />
          <span>
            {status?.paused
              ? "Taking a pause"
              : status?.state === "sleeping"
                ? "A little catnap"
                : "Happy to be here"}
          </span>
        </div>
      </section>
      <section className="controls" aria-label="Companion settings">
        <div className="setting">
          <div>
            <h2>Companion</h2>
            <p>
              {status?.paused
                ? "Resting until you’re ready."
                : "Settles down when your Mac is idle."}
            </p>
          </div>
          <button
            className="pill-button"
            disabled={!status}
            onClick={() => act(status?.paused ? "resume" : "pause")}
          >
            {status?.paused ? "Wake up" : "Pause"}
            <span aria-hidden="true">{status?.paused ? "↗" : "Ⅱ"}</span>
          </button>
        </div>
        <div className="setting">
          <div>
            <h2>A gentle stretch reminder</h2>
            <p>An occasional invitation to take a breath. Always optional.</p>
          </div>
          <button
            className={`switch ${status?.nudgesEnabled ? "switch--on" : ""}`}
            role="switch"
            aria-checked={status?.nudgesEnabled ?? false}
            aria-label="Gentle stretch reminders"
            disabled={!status}
            onClick={() =>
              act(status?.nudgesEnabled ? "nudge-off" : "nudge-on")
            }
          >
            <span />
          </button>
        </div>
      </section>
      <ProviderSetup />
      <CaptureControls />
      <div className="help-row">
        <p>
          Drag your cat to a cozy spot. Click for a little hello.
          <br />
          Right-click the cat to return here.
        </p>
        <button
          className="text-button"
          disabled={!status}
          onClick={() => act("pet")}
        >
          Say hello <span aria-hidden="true">♡</span>
        </button>
      </div>
      {(error || status?.persistenceError) && (
        <p className="error" role="alert">
          {error ||
            "Your preferences couldn’t be saved. Changes will last for this session."}
        </p>
      )}
      {!status && !error && (
        <p className="loading" role="status">
          Getting your cat settled…
        </p>
      )}
      <footer>
        <p>
          <span aria-hidden="true">◈</span> Capture off until enabled · Advice
          not connected
        </p>
        <button className="text-button" onClick={() => act("quit")}>
          Quit Miau
        </button>
      </footer>
    </main>
  );
}
const root = document.getElementById("root");
if (root)
  createRoot(root).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
