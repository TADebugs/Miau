# T0 testing and trial
For the lead and collaborator: verification of the local companion before model work.

Status: Active · Last updated: 2026-09-13

Run `npm run typecheck`, `npm run lint`, `npm test`, and `scripts/verify-m2.sh` on macOS with a graphical session. M1/M2 scripts share integration checks but explicitly report different human checkpoints. `verify-m0.sh` checks the current build; the historical one-visible-window M0 assertion is retained in PR #1's commit history.

Automated: exhaustive T0 state transitions; input validators; display clamping; atomic settings round-trip and invalid-file handling; real Electron window security flags; pause/resume; reminder toggle; denied malformed/unauthorized IPC; greeting; native position/settings across restart; transparent companion root.

The Electron test uses an isolated temporary user-data directory. UI-only screenshots of the test app are written to /private/tmp for visual inspection; this is test tooling, not a product screen-capture path. The product has no capture code.

## Human checkpoints — not claimed passed
- [ ] Drag the cat with a physical mouse; click another app through the surrounding transparent area.
- [ ] Check the cat is absent from Dock/app switcher; console can be reopened by right-click.
- [ ] Leave the machine idle for five minutes; cat sleeps, then wakes within the 15-second polling interval after activity.
- [ ] Test pause using console and Command-Shift-M; verify no nudges while paused.
- [ ] Enable nudges, work uninterrupted for 50 minutes, dismiss; confirm maximum one per hour.
- [ ] Unplug a monitor while the cat is on it; confirm recovery to a visible work area.
- [ ] Inspect dark mode, reduced motion and different display scale factors.
- [ ] Live with T0 for approximately one week before adding any model.

Record dates, annoyance/bug observations and whether the cat remains worth keeping. Do not create productivity logs or scores. Capture permission flows and signing are separate future human checkpoints.

## Not filled in
Week-long trial results, real monitor/permission QA, measured idle memory/CPU baseline and release readiness remain pending. A mock or unit test does not substitute for these observations.
