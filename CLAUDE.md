# Project rules

For agents and contributors.

Status: Active · Last updated: 2026-09-12

Read PRD.md and docs/GAPS_AND_DECISIONS.md. Never weaken isolation: contextIsolation true, sandbox true, nodeIntegration false. No Electron/Node imports in renderer. One typed, runtime-validated bridge; validate main-frame senders. No secrets in source/logs/browser storage or returned saved keys. No model HTML insertion. No images on disk, caches or crash dumps. Every future capture passes one consent/blocklist/pause gate with visible indication. Constants in config.ts. Pure logic, effects at edges, handled errors, no empty catches; split before exceeding 250 lines. Edit assigned files only. One writer per file. Runtime dependencies need purpose/size review. PRs declare tiers and decision IDs; tests and milestone verification must pass. No pushes/merges to main. Preserve licence, identity and lead-owned signing, ADR Decisions, accepted risks and privacy wording. No models before week-long T0 trial.

## Not filled in

Human contract acceptance and physical permission/signing checks remain pending.
