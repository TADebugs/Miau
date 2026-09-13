# Architecture

For contributors: the implemented T0 companion and its trust boundaries.

Status: Active · Last updated: 2026-09-13

Main owns window positioning, atomic settings writes, idle polling, pause, and timers. Sandboxed React renderers display the console and code-native SVG cat. The preload exposes only the typed T0 API. All handlers validate their main-frame sender; drag/hit-test also require the companion sender. Settings persist only position and nudge preference. No key, capture or model implementation exists.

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

## Requested cursor interaction — pending validation

D22 in [gap decisions](GAPS_AND_DECISIONS.md) proposes main-process `screen.getCursorScreenPoint()` polling every 50 ms only while awake, unpaused, and visible. A new typed gaze channel carries normalized direction only to the companion, where bounded CSS pupil transforms follow it. Pause and sleep reset pupils to neutral. Raw positions are never logged or stored; this design uses no input hook, screenshot, or model. This describes the approved scope, not a claim that implementation and lifecycle checks have passed.

Cursor implementation: src/main/gaze.ts, src/shared/gaze.ts, src/renderer/companion/Cat.tsx. Electron returns device-independent cursor coordinates: https://www.electronjs.org/docs/latest/api/screen#screengetcursorscreenpoint. No raw cursor position crosses IPC or is stored.

## Not filled in

Capture sequence: TODO(src/main/capture/canCapture.ts), after safety implementation and real-platform validation. The lead waived the week-long waiting prerequisite in D21; privacy, hardware, and signing checkpoints remain. Focused-app detection, provider setup, tray, login launch and release packaging remain deferred.
