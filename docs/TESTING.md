# T0 testing

For the lead and collaborator: verification of the local companion and remaining human checkpoints.

Status: Active · Last updated: 2026-09-13

Run `npm run typecheck`, `npm run lint`, `npm test`, and `scripts/verify-m2.sh` on macOS with a graphical session. M1/M2 scripts share integration checks but explicitly report different human checkpoints. `verify-m0.sh` checks the current build; the historical one-visible-window M0 assertion is retained in PR #1's commit history.

Automated: exhaustive T0 state transitions; input validators; display clamping; atomic settings round-trip and invalid-file handling; real Electron window security flags; pause/resume; reminder toggle; denied malformed/unauthorized IPC; greeting; native position/settings across restart; transparent companion root; bounded gaze math; paused/sleeping/hidden sampling suppression; single sampler registration; left/right pupil motion and pause neutralization.

The Electron test uses an isolated temporary user-data directory. UI-only screenshots of the test app are written to /private/tmp for visual inspection; this is test tooling, not a product screen-capture path. The product has no capture code.

## Human checkpoints — not claimed passed

- [ ] Drag the cat with a physical mouse; click another app through the surrounding transparent area.
- [ ] Check the cat is absent from Dock/app switcher; console can be reopened by right-click.
- [ ] Leave the machine idle for five minutes; cat sleeps, then wakes within the 15-second polling interval after activity.
- [ ] Test pause using console and Command-Shift-M; verify no nudges while paused.
- [ ] Enable nudges, work uninterrupted for 50 minutes, dismiss; confirm maximum one per hour.
- [ ] Unplug a monitor while the cat is on it; confirm recovery to a visible work area.
- [ ] Inspect dark mode, reduced motion and different display scale factors.
- [ ] Physically check cursor-following pupils across screen edges and display scales; confirm neutral eyes on pause/sleep and no gaze polling while hidden.

The lead waived the approximately week-long prerequisite under D21 in [gap decisions](GAPS_AND_DECISIONS.md). The old schedule is historical; no trial is claimed completed. D22 automated validation passes; physical cursor interaction remains a human checkpoint.

Record dates, annoyance/bug observations and whether the cat remains worth keeping. Do not create productivity logs or scores. Capture permission flows and signing are separate future human checkpoints.


## Optional setup checks (M3)

Run `scripts/verify-m3.sh`. Tests cover encrypted-only writes, unavailable encryption, replacement failures, corrupt/locked key deletion, serialized operations, strict IPC, safe network errors, bounded local responses/activity, unauthorized companion access, setup UI and provider persistence. Verification never generates a response. Tests use generated fake credentials and mocked encryption/network; no live credential is required.

- [ ] On macOS, save/restart/delete with real Keychain encryption and confirm no plaintext credential file.
- [ ] With your own key, explicitly verify authentication, then delete it; never paste credentials into issues or test logs.
- [ ] Check real local Ollama discovery, including no installed service.

## M4a capture — manual checks (not claimed passed)

Run `scripts/verify-m4.sh` for the gate, cancellation, native-protocol and consent UI tests. No automated test captures your windows or requests real OS permission.

- [ ] Consent off/cancelled: no native permission prompt and no capture.
- [ ] Explicit permission request: deny, then grant in System Settings; check helper/app attribution and relaunch if necessary.
- [ ] Select a harmless test window: visible cat indicator precedes one capture; result says discarded; no advice/network request.
- [ ] Password manager/bank/private-window titles are omitted. Unknown or untitled windows are denied. Change selected title/app identity before checking; capture is rejected.
- [ ] Pause, disable and cancel while preparing/active; no result survives. Lock/suspend disables session capture.
- [ ] Inspect full-screen Spaces, display unplug and cat obscuration: indicator must remain visible or the operation must fail closed.
- [ ] Compare fresh user-data directory contents around capture: no image files. Native stdout must never be redirected to a file during real tests.
- [ ] Quit/restart: capture, consent and custom blocklist edits reset. Confirm UI makes this clear.

## Not filled in

Real monitor/permission QA, cursor interaction validation, measured idle memory/CPU baseline and release readiness remain pending. No week-long trial results are available; D21 removes that waiting requirement. A mock or unit test does not substitute for these observations.
