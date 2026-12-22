# Miau

A small, local desktop cat for macOS.

**T0 development build:** drag your cat to a comfortable spot, watch its eyes follow your cursor, click for a hello, and let it nap when your Mac is idle. A console provides pause and optional gentle stretch reminders. Position and reminder preference survive restart.

Optional provider setup supports encrypted Anthropic keys and explicit local Ollama discovery. A development-only, consent-based single-window capture check is available; no inference is implemented. This is not a signed release.

## Run locally

Use Node 22.12+ and npm on macOS:

```sh
npm ci
npx install-electron
npm run dev
```

The console and cat open together. Right-click the cat to reopen the console. Command-Shift-M toggles pause. Reminders ship off; enabling them allows a nudge after 50 minutes without a five-minute idle break, at most once an hour. Quit from the console.

```sh
npm run typecheck
npm run lint
npm test
scripts/verify-m2.sh
```

See [gap decisions](docs/GAPS_AND_DECISIONS.md), [architecture](docs/ARCHITECTURE.md), [testing checklist](docs/TESTING.md), and [dependency footprint](docs/DEPENDENCIES.md). Existing licence: [MIT](LICENSE).


## Optional provider setup

Open provider setup in the console. Saving a key uses Electron safeStorage encryption; unavailable encryption disables saving. Verification explicitly contacts Anthropic’s models endpoint without generating advice. Only saved-key presence and its last four characters return to the UI. Delete removes the encrypted file, including when it cannot be decrypted. Selecting Ollama does not contact it until you choose Check local models. Discovery does not establish vision capability.

Run `scripts/verify-m3.sh` for setup checks. Enable the repository pre-commit checks with `git config core.hooksPath .githooks`; install the official Gitleaks CLI or set `GITLEAKS_BIN`.

## Window capture development check

See [capture setup and limitations](docs/CAPTURE.md). Capture defaults off, expires on quit, and sends nothing to a model. Run `scripts/verify-m4.sh` for automated safeguards. Native capture requires macOS14+ and Xcode command-line tools; run `npm run build` before `npm run dev` to build its helper. Packaged capture is not enabled yet.

## Not filled in

No released download, signing or privacy-policy document. The lead waived the week-long waiting prerequisite to expedite delivery; safety checks still apply before model/capture functionality. See D21 in the gap decisions. Cursor-following eyes are implemented and automated checks pass (D22). Physical click-through, monitor changes and real idle behavior still need human QA.
