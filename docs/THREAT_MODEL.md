# Threat model

For reviewers of Miau's credential and optional capture boundaries.

Status: Draft · Last updated: 2026-09-25

Assets: credentials, window pixels and titles, user consent, and trust in the companion.

| Threat | Boundary and implemented mitigation | Evidence |
| --- | --- | --- |
| Renderer asks for secrets or bypasses consent | Sandboxed renderer → typed preload → main-frame sender and exact payload validation; saved keys never returned | `src/main/windows.ts`, `setup-ipc.ts`, `capture-ipc.ts`, setup/capture validation tests |
| Sensitive or stale window is selected | Console selection → single gate → native identity/blocklist rechecks, no display fallback | `src/main/capture/canCapture.ts`, `service.ts`, `native/Windows.swift` |
| Capture continues after cancellation | Abort kills bounded native child; no overlap; pause/lock/suspend/renderer lifecycle invalidate work; late results cleared | `service.ts`, `native-runner.ts`, `capture-ipc.ts`, capture/native tests |
| Capture happens without visible notice | Companion-only acknowledgment after rendering plus lead time; hidden/crashed companion denies; timeout cancels | `CaptureIndicator.tsx`, `indicator.ts`, `capture-ipc.ts` |
| Window pixels are persisted or exposed through IPC | Native in-memory encoding/stdout only; bounded main buffers cleared/discarded; helper core dumps disabled; no image response contract | `native/*.swift`, `native-runner.ts`, `service.ts`, `src/shared/capture.ts` |
| Keys leak into files/logs/provider errors | safeStorage encryption before atomic writes, static errors, ephemeral enum events, secret scanning | `src/main/setup/*`, `.github/workflows/ci.yml` |
| Dependency or distributed binary is tampered with | Lockfile, audit and secret scan implemented; signing/notarization not yet implemented | `package-lock.json`, CI; lead-owned release checkpoint |

Capture-test flow makes no network request. The existing provider-verification flow sends a key only to the fixed provider metadata endpoint on explicit action. Model-output injection is not yet applicable to capture: no advice implementation is connected, and no captured content can execute tools.

## Accepted risks

Pending lead authorship. No risks are accepted on the lead's behalf.

## Not filled in

Native OS checks cannot atomically freeze changing window content with policy metadata; unchanged-title and transient changes require evaluation. OS swap/crash behavior, actual permissions, native-helper identity, indicator visibility under desktop modes, inference boundaries, cost enforcement and signing remain unvalidated or unimplemented. Do not interpret this draft or passing mocks as a privacy-policy or release-readiness claim.
