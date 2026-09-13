# Architecture

For contributors: current M0 trust boundaries.

Status: Draft · Last updated: 2026-09-12

Main creates one visible console and a hidden companion. Both are sandboxed. One preload bridge exposes typed T0 methods; M0 implements only status. No capture or provider implementation exists.

```mermaid
flowchart TB
 Console[Sandboxed console] --> API[Isolated preload: window.api]
 Companion[Sandboxed hidden companion] --> API
 API --> IPC[Main: validated status sender]
```

Sources: src/main/index.ts, src/preload/index.ts, src/shared/ipc.ts.

## Not filled in

State diagram: TODO(src/shared/state/catMachine.ts), M2. Capture sequence: TODO(src/main/capture/canCapture.ts), after the week-long T0 trial.
