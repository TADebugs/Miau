# Project rules

For agents and contributors.

Status: Active · Last updated: 2026-09-13

Read PRD.md and docs/GAPS_AND_DECISIONS.md. Never weaken isolation: contextIsolation true, sandbox true, nodeIntegration false. No Electron/Node imports in renderer. One typed, runtime-validated bridge; validate main-frame senders. No secrets in source/logs/browser storage or returned saved keys. No model HTML insertion. No images on disk, caches or crash dumps. Every future capture passes one consent/blocklist/pause gate with visible indication. Constants in config.ts. Pure logic, effects at edges, handled errors, no empty catches; split before exceeding 250 lines. Edit assigned files only. One writer per file. Runtime dependencies need purpose/size review. PRs declare tiers and decision IDs; tests and milestone verification must pass. No pushes/merges to main. Preserve licence, identity and lead-owned signing, ADR Decisions, accepted risks and privacy wording. Latest authority: D21 in docs/GAPS_AND_DECISIONS.md supersedes the week-long T0 waiting prerequisite following the lead's instruction to expedite. Proceed with implementation while retaining real hardware, capture/privacy, and signing checkpoints; do not claim the trial completed. D22 cursor-following eyes are implemented and tested. D23 adds optional console-only provider setup; M4a adds gated local window checks, with no inference. See D25–D28; no real capture/permission QA or packaged capture is claimed.

## Not filled in

Human contract acceptance and physical permission/signing checks remain pending.
