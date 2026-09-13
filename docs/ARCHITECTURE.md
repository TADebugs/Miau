# Architecture

For contributors: the implemented T0 companion and its trust boundaries.

Status: Active · Last updated: 2026-09-13

Main owns window positioning, atomic settings writes, idle polling, pause, and timers. Sandboxed React renderers display the console and code-native SVG cat. The preload exposes the typed companion and optional setup API. All handlers validate their main-frame sender; drag/hit-test also require the companion sender. Companion settings persist position and nudge preference. Optional setup stores provider preference and encrypted credentials separately. Capture and inference remain unimplemented.

```mermaid
flowchart TB
 subgraph Sandboxed[Sandboxed renderers]
  Console[Console controls]
  Cat[SVG cat and text bubble]
 end
 Console --> Bridge[Isolated preload: window.api]
 Cat --> Bridge
 Bridge --> IPC[Main: sender and payload validation]
 IPC --> Windows[Native window positioning]
 IPC --> Settings[Atomic settings JSON]
 IPC -->|console only| Setup[Serialized provider setup]
 Setup --> Vault[safeStorage encrypted credential file]
 Setup --> Preference[Provider preference JSON]
 Setup -->|explicit verify, fixed host| Anthropic[Anthropic models metadata]
 Setup -->|explicit discovery, loopback| Ollama[Ollama model names]
 Idle[OS idle time] --> Timers[Bounded timers]
 Timers --> State[Pure T0 transitions]
 State --> Bridge
 Cursor[OS cursor position, memory only] --> Gaze[Main: normalize and deduplicate]
 Gaze -->|typed direction only| Bridge
 Bridge --> Cat
```

```mermaid
stateDiagram-v2
 [*] --> idle
 idle --> blink: BLINK
 blink --> idle: SETTLED
 idle --> sleeping: IDLE
 blink --> sleeping: IDLE
 waking --> sleeping: IDLE
 sleeping --> waking: ACTIVITY
 waking --> idle: SETTLED
 idle --> dragged: DRAG_START
 blink --> dragged: DRAG_START
 sleeping --> dragged: DRAG_START
 waking --> dragged: DRAG_START
 dragged --> idle: DRAG_END
```

Pausing resets to idle and suppresses state transitions and nudges. The state test enumerates every state/event pair; ignored events preserve state. Drag positioning remains available while paused. CSS breathing honors reduced-motion preferences.

Sources: src/main/{index,windows,storage,timers,validation}.ts; src/shared/state/catMachine.ts; src/preload/index.ts; src/renderer/companion/Cat.tsx.

## Cursor interaction — implemented

D22 in [gap decisions](GAPS_AND_DECISIONS.md) implements main-process `screen.getCursorScreenPoint()` polling every 50 ms only while awake, unpaused, and visible. A new typed gaze channel carries normalized direction only to the companion, where bounded CSS pupil transforms follow it. Pause and sleep reset pupils to neutral. Raw positions are never logged or stored; this design uses no input hook, screenshot, or model. Automated direction, suppression and lifecycle checks pass; physical feel remains a human checkpoint.

Cursor implementation: src/main/gaze.ts, src/shared/gaze.ts, src/renderer/companion/Cat.tsx. Electron returns device-independent cursor coordinates: https://www.electronjs.org/docs/latest/api/screen#screengetcursorscreenpoint. No raw cursor position crosses IPC or is stored.

## Optional provider setup

The console invokes two narrow setup channels through preload. Main validates the console sender and exact command shape, serializes storage operations, and returns metadata only. safeStorage encrypts credentials before atomic filesystem writes. Provider selection is separate nonsecret JSON. Only explicit verification/discovery uses fixed network endpoints with timeouts and redirect rejection. Neither endpoint generates advice. Capture and inference remain unimplemented. See D23–D24 for review decisions.

## Not filled in

Capture sequence: TODO(src/main/capture/canCapture.ts), after safety implementation and real-platform validation. The lead waived the week-long waiting prerequisite in D21; privacy, hardware, and signing checkpoints remain. Focused-app detection, tray, login launch and release packaging remain deferred.

