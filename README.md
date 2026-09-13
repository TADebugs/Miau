# Miau

A small, local desktop cat for macOS.

**T0 development build:** drag your cat to a comfortable spot, watch its eyes follow your cursor, click for a hello, and let it nap when your Mac is idle. A console provides pause and optional gentle stretch reminders. Position and reminder preference survive restart.

No model calls or screen capture are implemented. This is not a signed release.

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

## Not filled in

No released download, signing, provider setup or privacy-policy document. The lead waived the week-long waiting prerequisite to expedite delivery; safety checks still apply before model/capture functionality. See D21 in the gap decisions. Cursor-following eyes are implemented and automated checks pass (D22). Physical click-through, monitor changes and real idle behavior still need human QA.
