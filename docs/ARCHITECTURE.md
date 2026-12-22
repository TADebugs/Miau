# Architecture

For contributors: the implemented T0 companion and its trust boundaries.

Status: Active · Last updated: 2026-09-13

Main owns window positioning, atomic settings writes, idle polling, pause, and timers. Sandboxed React renderers display the console and code-native SVG cat. The preload exposes the typed companion and optional setup API. All handlers validate their main-frame sender; drag/hit-test also require the companion sender. Companion settings persist position and nudge preference. Optional setup stores provider preference and encrypted credentials separately. Explicit window capture checks are implemented for development; inference remains unimplemented.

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
 IPC --> Gate[Single capture policy gate]
 Gate --> Indicator[Companion painted-indicator acknowledgment]
 Indicator --> Native[Swift selected-window adapter]
 Native --> Discard[Memory-only JPEG then discard]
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

The console invokes two narrow setup channels through preload. Main validates the console sender and exact command shape, serializes storage operations, and returns metadata only. safeStorage encrypts credentials before atomic filesystem writes. Provider selection is separate nonsecret JSON. Only explicit verification/discovery uses fixed network endpoints with timeouts and redirect rejection. Neither endpoint generates advice. Explicit window capture checks are implemented for development; inference remains unimplemented. See D23–D24 for review decisions.

## Explicit capture check (M4a)

```mermaid
sequenceDiagram
 actor User
 participant Console as Sandboxed console
 participant Main as Main policy gate
 participant Cat as Sandboxed cat
 participant Helper as Native helper
 User->>Console: Enable with session consent
 Console->>Main: enable(consentVersion)
 User->>Console: Request permission, then refresh
 Console->>Main: permission / refresh
 Main->>Main: Check enabled, consent, pause, snooze
 Main->>Helper: Permission request / metadata only
 Helper-->>Main: Status / window metadata
 Main-->>Console: Filtered windows with opaque IDs
 User->>Console: Choose window; Check this window
 Console->>Main: capture(id)
 Main->>Main: Check gate and single-flight
 Main->>Cat: Show capture indicator
 Cat-->>Main: Acknowledge after rendering
 Main->>Main: Recheck permission, policy, identity
 Main->>Helper: Selected window only, abortable
 Helper->>Helper: Revalidate, capture, revalidate
 Helper-->>Main: Bounded JPEG in memory
 Main->>Main: Recheck cancellation; clear image buffer
 Main-->>Console: Checked and discarded (no image)
 Note over Main,Helper: Abort on pause, cancel, disable, lock, suspend or window lifecycle
```

`src/main/capture/*`, `native/*`, and `src/renderer/console/CaptureControls.tsx` implement this path. No automatic capture, provider call or image channel exists. Session consent does not authorize model transmission. See [capture checkpoint](CAPTURE.md) for human checks and metadata-race limitations.

## Not filled in

Native capture and OS permission behavior need real-platform validation; M4 advice, cost enforcement and model consent remain TODO. The lead waived the week-long waiting prerequisite in D21; privacy, hardware, and signing checkpoints remain. Focused-app detection, tray, login launch and release packaging remain deferred.

