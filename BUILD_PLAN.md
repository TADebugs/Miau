# Miau — Build Plan

> Project name: **Miau**. Bundle identifier: **`site.tanmaydesai.miau`** — locked, derived from a domain the author owns. It is the app's identity to macOS (Screen Recording grant, Application Support directory, Keychain entry, login item, single-instance lock). Changing it after anyone has installed is a migration, not a rename: every user re-grants the permission and re-enters their key. Set it once in `electron-builder.yml` at M0 and never touch it.

Target: a signed, notarized, auto-updating desktop app that anyone can download and run. No backend. Users bring their own API key or run a local model.

---

## 0. Ground rules for working with the agent

These are the rules that keep a vibe-coded repo from rotting. Put them in `CLAUDE.md` / `.cursorrules` at the repo root so every session inherits them.

```markdown
# Project rules

## Stack
Electron + React + TypeScript (strict). Vite. electron-builder. Vitest + Playwright.

## Hard constraints — never violate, never "temporarily" disable
- `nodeIntegration: false`, `contextIsolation: true`, `sandbox: true` on every BrowserWindow.
- Renderer code may NOT import `electron`, `fs`, `path`, `child_process`, or any Node builtin.
  All privileged work goes through a typed IPC channel declared in `src/shared/ipc.ts`.
- No secret, key, token, or credential is ever written to a source file, a log line,
  localStorage, sessionStorage, or IndexedDB.
- Model output is rendered with `textContent` / React children only. Never `innerHTML`,
  never `dangerouslySetInnerHTML`.
- No screenshot is ever written to disk.
- No new runtime dependency without asking me first. State what it does and its install size.

## Style
- Every timing value, interval, threshold, and dimension lives in `src/shared/config.ts`.
  No magic numbers in feature code.
- One concern per module. If a file passes 250 lines, propose a split before adding to it.
- Pure functions for anything testable. Side effects live at the edges.
- Errors are handled where they occur. Never swallow with an empty catch.

## Workflow
- Work only on files I name. Do not refactor unrelated code.
- After each change: `npm run typecheck && npm run lint && npm test` must pass.
- Explain what you changed in 3 lines before showing me diffs.
```

Re-paste the hard constraints into any prompt that touches window creation, IPC, or storage. Agents drift back to `nodeIntegration: true` because most Electron tutorials on the internet do it.

---

## 1. Repo layout

```
miau/
├─ .github/
│  ├─ workflows/{ci.yml,release.yml}
│  ├─ ISSUE_TEMPLATE/{bug.yml,feature.yml}
│  └─ pull_request_template.md
├─ assets/
│  ├─ sprites/          # cat_idle.png, cat_sleep.png, ...
│  ├─ icons/            # icon.icns, icon.ico, icon.png
│  └─ build/            # dmg background, entitlements.plist
├─ docs/
│  ├─ PRD.md  ARCHITECTURE.md  THREAT_MODEL.md  PRIVACY.md
│  ├─ RELEASE.md  TESTING.md
│  └─ adr/0001-electron-over-tauri.md
├─ src/
│  ├─ main/             # Electron main process
│  │  ├─ index.ts
│  │  ├─ windows/{console.ts,companion.ts,tray.ts}
│  │  ├─ capture/       # desktopCapturer, downscale, blocklist gate
│  │  │  └─ permission/ # one file per platform behind CapturePermission
│  │  ├─ llm/           # provider interface + anthropic.ts + ollama.ts
│  │  ├─ storage/       # electron-store (settings) + safeStorage (key)
│  │  └─ ipc/           # handler registration, one file per domain
│  ├─ preload/index.ts  # contextBridge, the ONLY bridge
│  ├─ renderer/
│  │  ├─ console/       # the settings/status panel UI
│  │  └─ companion/     # the cat: sprite, bubble, drag
│  └─ shared/
│     ├─ ipc.ts         # channel names + payload types, single source of truth
│     ├─ config.ts      # every constant
│     └─ state/catMachine.ts   # pure state machine, fully unit tested
├─ tests/{unit,e2e}/
├─ CLAUDE.md  README.md  LICENSE  SECURITY.md  CHANGELOG.md
└─ electron-builder.yml
```

---

## 2. Git strategy

Solo project that strangers will download → **trunk-based with short-lived branches and tagged releases.** Not GitFlow; GitFlow's `develop` branch is overhead you'll abandon by week three.

**Branches**
- `main` — always releasable. Protected. No direct pushes, even by you.
- `feat/<milestone>-<slug>` — one per milestone below. Lives days, not weeks.
- `fix/<slug>`, `chore/<slug>`, `docs/<slug>`
- Delete the branch on merge.

**Protect `main` now, before the first commit** (Settings → Branches → Add rule):
- Require a PR before merging
- Require status checks: `typecheck`, `lint`, `test`, `build`
- Require branches to be up to date
- Include administrators ← this is the one people skip, and it's the one that matters when you're solo

**Commits** — Conventional Commits, because `release-please` / `changesets` generate your changelog from them for free:

```
feat(companion): add sleep state after 5min idle
fix(capture): respect blocklist when window title is empty
chore(deps): bump electron to 32.1.0
docs(adr): record decision to skip telemetry
```

**Versioning** — semver, tagged `v0.1.0`. Pre-1.0 while you're breaking things. Your auto-updater keys off these tags, so never move or delete one after publishing.

**Day-one setup**

```bash
git init && git branch -M main
# .gitignore FIRST — before any npm install
npx gitignore node
printf '\n.env\n.env.*\ndist/\nrelease/\n*.p12\n*.mobileprovision\nassets/build/*.plist.local\n' >> .gitignore
git add . && git commit -m "chore: initial commit"
npx husky init
echo 'npm run typecheck && npm run lint && npx lint-staged' > .husky/pre-commit
# secret scanning, locally, before it ever reaches GitHub
brew install gitleaks   # or: winget install gitleaks
echo 'gitleaks protect --staged --no-banner' >> .husky/pre-commit
```

---

## 3. Milestones

Each one: a branch, a prompt, and a **done-when** you can actually check. Do not start the next until done-when passes. The prompts assume `CLAUDE.md` from §0 is in the repo.

### M0 — Skeleton
`feat/m0-skeleton`

```
Scaffold an Electron + React + TypeScript app using electron-vite.

Requirements:
- Two windows. `console` (800x600, normal window, opens on launch) and
  `companion` (created but hidden for now).
- Main/preload/renderer split exactly as described in CLAUDE.md.
- `src/shared/ipc.ts` exports a const object of channel names and a TS interface
  mapping each channel to its request and response types. Preload exposes
  `window.api` typed against that interface and nothing else.
- Scripts: dev, build, typecheck, lint, test, format.
- ESLint flat config + Prettier + TypeScript strict + noUncheckedIndexedAccess.
- Vitest configured, with one passing placeholder test.
- Do NOT add any other dependency.

Then show me the preload file and the BrowserWindow options so I can verify
the security flags myself.
```

**Done when:** `npm run dev` opens one window; `npm run typecheck && npm run lint && npm test` is clean; preload exposes exactly one bridged object.

---

### M1 — The cat exists
`feat/m1-companion-window`

```
Create the companion window and make a static sprite draggable.

Window options: frameless, transparent, alwaysOnTop with level 'floating',
skipTaskbar, resizable false, hasShadow false, focusable false,
width/height from config (default 180x180), positioned bottom-right of the
primary display's work area.

Click-through: call setIgnoreMouseEvents(true, { forward: true }) on creation.
In the renderer, on pointerenter of the sprite element, IPC to main to set
ignore=false; on pointerleave, set it back to true. This makes the cat clickable
while the transparent area around it stays click-through.

Dragging: custom pointer-event drag that IPC's deltas to main, which calls
win.setPosition. Do NOT use -webkit-app-region: drag — it fights the
click-through logic.

Persist x/y to electron-store on drag end, restore on launch, and clamp to the
nearest display's bounds so a saved position from a disconnected monitor doesn't
strand the window offscreen.
```

**Done when:** cat sits bottom-right, you can drag it, you can click things *behind* it, position survives a restart, and it doesn't appear in the taskbar/dock switcher.

---

### M2 — Animation + state machine
`feat/m2-animation`

```
Task A — pure state machine, no rendering.
Create src/shared/state/catMachine.ts. Pure, no imports from electron or react.

States: idle | blink | sleeping | waking | thinking | talking | dragged | error
Events: TICK | IDLE_THRESHOLD_PASSED | USER_ACTIVITY | REQUEST_START |
        REQUEST_SUCCESS | REQUEST_ERROR | DRAG_START | DRAG_END

Export `transition(state, event, ctx): State` as a pure function and a table of
which sprite sheet + frame count + fps each state uses. All values from config.ts.

Write exhaustive Vitest tests: every state x every event, plus the rules that
dragging interrupts anything, that USER_ACTIVITY always wakes from sleeping,
and that error auto-returns to idle after config.ERROR_DISPLAY_MS.

Task B — rendering, only after A's tests pass.
A <Sprite> component that takes a state and renders a div with a sprite-sheet
background and a CSS steps() animation. No JS animation loop, no requestAnimationFrame.
Preload all sheets on mount so first transition doesn't flash.

Task C — wire powerMonitor.getSystemIdleTime() in main, polled every 15s, and
emit IDLE_THRESHOLD_PASSED / USER_ACTIVITY over IPC.
```

**Done when:** cat blinks randomly, falls asleep after the configured idle time, wakes on mouse movement. Zero AI involved yet.

**On achievability** — the entire animation system is this:

```css
.sprite {
  width: 128px; height: 128px;
  background-image: url('/sprites/cat_idle.png'); /* 6 frames = 768px wide */
  animation: play 1s steps(6) infinite;
}
@keyframes play { from { background-position: 0 0; } to { background-position: -768px 0; } }
```

Swap the `background-image` and frame count per state. That's the whole thing. Get CC0 cat sprite sheets from itch.io to start, redraw in Aseprite later — do not block the build on art.

---

### M3 — Console panel + key storage
`feat/m3-console-keychain`

```
Build the console window UI: a compact native-feeling status panel, VPN-client
style. Sections: Status (connected / paused / no key), Provider (Anthropic | Ollama),
API key input (password field, masked, "Verify" button), Capture toggle,
Cadence settings, Blocklist editor, Activity log (last 50 events, no image data),
Quit.

Key storage: main process only, via Electron's safeStorage
(encryptString/decryptString) with the ciphertext in electron-store. If
safeStorage.isEncryptionAvailable() is false, refuse to store the key and show
an inline warning — do not silently fall back to plaintext.

The key must never cross IPC back to the renderer. The renderer sends the key
in on save and thereafter only ever receives a boolean `hasKey` and a masked
last-4. Verification happens in main with a minimal request and returns only
ok/error-code.

Log redaction: a single `redact()` util that every logger call runs through,
stripping anything matching an API-key shape.
```

**Done when:** paste a key, hit Verify, get a green check; grep the entire app data directory for the key and find nothing; the renderer devtools has no path to it.

> Do not hardcode a model ID from memory. Pull the current model list from `https://docs.claude.com/en/docs/about-claude/models` when you wire the provider, and pin the chosen string in `config.ts` with a comment giving the date you checked.

---

### M4 — Manual capture → advice
`feat/m4-capture-manual`

```
Click the cat -> one screenshot -> one vision request -> speech bubble. Manual
trigger only, no timers.

Capture in main:
- desktopCapturer.getSources({ types: ['screen'], thumbnailSize: downscaled })
- Downscale so the longest edge is config.CAPTURE_MAX_EDGE (1024). Never send
  a full-res frame.
- Encode to JPEG base64 in memory. The buffer must be dereferenced immediately
  after the request resolves. Never write to disk, never to a temp file.

Provider abstraction FIRST: src/main/llm/provider.ts exports
  interface Provider { name: string; advise(input: {imageB64, prompt, signal}): Promise<string> }
Implement anthropic.ts against it. Ollama comes in M6 as a second implementation.
Feature code must never import a provider directly — only the interface, resolved
through a small factory reading settings.

Bubble: a positioned div above the cat, text rendered as React children,
auto-dismiss after a duration scaled to text length, dismissible on click.
Cap displayed text at config.BUBBLE_MAX_CHARS with a "more" expander.

Permissions: route every capture through a platform-agnostic
`ensureCapturePermission(): Promise<'granted'|'denied'|'needs-restart'>` in
src/main/capture/permission.ts, with a per-platform implementation behind it.
Feature code never branches on process.platform. For M4 a minimal implementation
is fine — the real first-run flow is M4.5, which comes next and is not optional.
```

**Done when:** click cat on a code editor → it says something relevant. Permission denial shows a helpful panel, not a crash.

---

### M4.5 — First run, permissions, and app identity
`feat/m45-first-run`

Where most desktop apps lose their users. The rules differ sharply by OS, so the behaviour goes behind one interface and the per-platform quirks stay in one file each. See §6 for the full platform matrix and the reasoning.

```
Build the first-run flow. Order matters — delight before friction.

1. Install-location guard (runs before anything else, all platforms):
   if the executable path is inside a randomized/quarantined/read-only location
   (macOS translocation under /private/var/folders/, running from a mounted
   volume, running from a temp extract dir), show a blocking dialog telling the
   user to move the app to the normal applications location and reopen, then quit.
   Permissions bind to app identity and path; skipping this guard produces
   grants that silently vanish and look like our bug.

2. Console welcome: what it does, what it never does, where data goes.
3. Provider + API key setup, verified.
4. The cat appears and is fully alive — animation, drag, sleep, blink.
   NO permission has been requested yet. Anyone who stops here still has a pet.
5. On the FIRST click for advice: show our own explanation panel, then trigger
   the OS permission flow via ensureCapturePermission().

Implement src/main/capture/permission.ts:
  interface CapturePermission {
    status(): Promise<'granted'|'denied'|'unknown'>   // read-only, no prompt
    register(): Promise<void>   // cause the OS to know we want this
    openSettings(): Promise<void>
    requiresRestartAfterGrant: boolean
  }
One implementation per platform in permission/{darwin,win32,linux}.ts.
Feature code imports the interface only.

Post-grant recovery (all platforms that need it):
- Poll status() every config.PERMISSION_POLL_MS while the settings pane is open.
- On flip to 'granted', if requiresRestartAfterGrant, show a "Restart Miau"
  button that calls app.relaunch(); app.exit(0). Never silently restart.
- Never busy-poll forever: stop after config.PERMISSION_POLL_TIMEOUT_MS and
  fall back to a manual "I've granted it" button.

App identity — set once, never change:
- appId in electron-builder.yml is `site.tanmaydesai.miau`. Already decided; do not change it.
- Sign every build with the same identity, even a free self-signed one.
  Permissions are keyed to signature; a changed signature = a new app to the OS
  = every user re-grants.
- Only the release engineer's certificate signs distributables (see §6, "Who
  signs"). Collaborators build ad-hoc locally and will re-grant on every rebuild;
  document that in CONTRIBUTING rather than working around it.

Write docs/FIRST_RUN.md as you go: per-OS screenshots of every dialog the user
will hit, including the security warnings. Never instruct users to disable a
security check from a terminal.
```

**Done when:** on a clean machine, a user who has never seen the app reaches a working cat giving advice without asking you a question — and the grant survives a rebuild and reinstall.

---

### M5 — Consent, blocklist, indicator
`feat/m5-capture-safety`

This is the milestone that decides whether strangers trust your app. Don't compress it.

```
Implement the capture gate. Every capture request passes through one function,
`canCapture(): {ok: true} | {ok: false, reason: string}`, and no capture path
may bypass it. Unit test it directly.

Gate rules:
1. Master toggle is on.
2. First-run consent has been given (explicit modal, explains what is captured,
   where it is sent, that it is never stored — default is OFF, the user opts in).
3. The focused window's owner app and title are not on the blocklist.
4. Not inside a user-set snooze window.

Blocklist: ships with sensible defaults (password managers, browser windows whose
title matches banking/auth patterns, anything in a private/incognito window where
detectable) and is user-editable in the console. Matching is case-insensitive
substring on app name and window title. Unknown/undetectable focused window =
deny, not allow.

Indicator: whenever a capture actually occurs, the cat plays a distinct visible
animation. The user must always be able to tell a frame was taken. Never capture
invisibly.

Global shortcut to pause everything instantly, shown in the console.
```

**Done when:** open your password manager, click the cat, and it declines with a visible reason. Someone reading your README can verify each rule in the source.

---

### M6 — Ollama + cadence
`feat/m6-local-provider`

```
Second Provider implementation against the existing interface. Detect Ollama by
GET http://127.0.0.1:11434/api/tags with a 500ms timeout at startup and on
provider change — never bundle or auto-install it, never spawn it.

Model tiering, exposed in the console as one dropdown (Low / Balanced / Cloud):
- Low: a small local vision model (moondream-class, ~2GB resident)
- Balanced: a mid local vision model (~4-5GB resident)
- Cloud: the Anthropic provider

RAM discipline — the point of the whole feature:
- Send `keep_alive` on every request, from config (default "60s"). This unloads
  the model from RAM shortly after use instead of pinning gigabytes while the
  user is doing something else. Make it user-visible: "Keep model loaded"
  = off (low RAM, ~2-4s first-call delay) / on (instant, holds RAM).
- Read os.totalmem() at startup. If total RAM < config.MIN_RAM_FOR_LOCAL,
  disable local tiers in the UI with an explanatory tooltip rather than letting
  the user swap their machine to death.
- Never run two local requests concurrently. Single-flight queue, drop the older.

Cadence (event-driven, from config):
- On explicit click: always.
- On focused-app change, debounced by config.APP_SWITCH_DEBOUNCE_MS, and at most
  once per config.MIN_INTERVAL_MS.
- Slow heartbeat, default 10 minutes, user-adjustable, off by default.
Every path goes through canCapture() from M5 and through the same single-flight queue.
```

**Done when:** kill Ollama and the app degrades to cloud without an error dialog; Activity Monitor / Task Manager shows RAM released ~60s after a local call.

---

### M7 — Tray, autostart, settings, polish
`feat/m7-shell`

```
Tray icon (template image on macOS so it themes correctly) with menu: Pause/Resume,
Open Console, Sleep the cat, Check for updates, Quit.
Right-click context menu on the cat itself mirroring the key items.
app.setLoginItemSettings with openAsHidden, off by default, toggle in console.
Single-instance lock — second launch focuses the console instead of spawning a
second cat.
Graceful multi-display: reposition on display-added / display-removed /
display-metrics-changed.
```

---

### M8 — Tests, fallbacks, CI
`feat/m8-ci`  → see §4 and §5.

### M9 — Signing, notarization, auto-update, v1.0.0
`feat/m9-release`  → see §7.

---

## 4. Testing

Three layers. Don't chase coverage numbers; cover the things that break.

**Unit (Vitest)** — pure logic only, fast, runs on pre-commit:
- `catMachine` transitions (exhaustive)
- `canCapture()` gate, including every deny reason
- blocklist matching, including empty/unicode/very long titles
- `redact()` against a fixture file of realistic-looking secrets
- image downscale math
- provider response parsing, including malformed and empty responses

**Integration (Vitest, mocked Electron)** — IPC handlers reject unknown channels and malformed payloads; storage round-trips; provider factory picks correctly and falls back.

**E2E (Playwright's Electron runner — you already have the Playwright MCP set up)**:
- app launches, console window appears
- entering an invalid key shows an error, a valid-shaped one persists across restart
- companion window exists with the expected transparent/always-on-top flags
- capture toggle off → clicking cat produces no network call (assert via a stubbed provider)
- first run shows consent modal and defaults to OFF

**Manual QA checklist** (`docs/TESTING.md`, run before every release, per OS): fresh install on a clean VM, permission grant flow, denial flow, laptop sleep/wake, monitor unplug, offline, key revoked mid-session, update from previous version.

---

## 5. Fallback matrix

Build this as an explicit table in code (`src/main/llm/fallback.ts`), not as scattered try/catch. The rule: **the cat never disappears and never shows a stack trace.**

| Failure | Behaviour | Cat shows |
|---|---|---|
| No API key set | Skip request, open console | Confused emote, "set me up?" |
| Key invalid / 401 | Disable provider, prompt re-entry | Error emote, once — not on a loop |
| Rate limited / 429 | Exponential backoff, respect retry-after, suppress duplicate notices | Sleepy emote |
| Network offline | Detect via `net.isOnline()`, queue nothing, skip | Idle, silent |
| Cloud 5xx / timeout | Retry once, then fall back to local if configured | Thinking → result or shrug |
| Ollama not running | Fall back to cloud if a key exists, else disable tier silently | Idle |
| Local model OOM | Catch, drop to smallest tier, warn once in console | Shrug |
| Screen permission denied | Capture disabled, console banner with fix steps | Sleeping |
| Permission granted but process not restarted | Detect flip, offer explicit restart button | Sleeping |
| Running from a quarantined / randomized path | Blocking dialog on launch, then quit — never run degraded | — |
| App absent from the OS permission list | Force-register with a 1x1 throwaway capture, then reopen the pane | Thinking |
| Capture blocked by blocklist | No request, log reason | Shush emote |
| Sprite asset missing | Render last good frame | (static) |
| Renderer crash | Auto-recreate companion window once, then stop | — |

Spend guard: a hard daily request cap and a rolling token counter in the console, both enforced in main. Users trust an app more when it shows them the meter.

---

## 6. Platform reality: first run, permissions, and identity

Primary target is macOS, which is also the strictest of the three. Build against the strict case and the others cost almost nothing — but keep the branches isolated so adding Windows or Linux later is a new file, not a refactor.

### What differs

| | macOS | Windows | Linux |
|---|---|---|---|
| Screen-capture permission | Yes, TCC. Explicit user grant | **None.** Nothing to ask for | Wayland: portal prompt. X11: none |
| Grant survives app update | Only if signing identity + bundle id are stable | n/a | Portal grant may need re-consent per session |
| Restart required after grant | **Yes** — the answer is cached per process | n/a | Usually no |
| Unsigned first-launch friction | Blocked; user must go to System Settings → Privacy & Security → Open Anyway | SmartScreen warning → More info → Run anyway | None |
| Unsigned auto-update | Does not work | Works | Works |
| Install-location trap | App Translocation — running from the DMG or a quarantined folder gives a randomized read-only path, and grants evaporate | Rare | Rare (AppImage temp mounts) |

### The four traps, in the order they'll bite you

1. **Translocation.** Opening the app straight from the DMG makes every grant temporary. The install-location guard in M4.5 is the fix, plus a DMG layout with an Applications symlink and an arrow so people drag it before launching.
2. **Read-only status checks don't register the app.** On macOS, `systemPreferences.getMediaAccessStatus('screen')` is read-only — it does not tell the OS you want the permission, so your app never appears in the Screen Recording list and the user opens a settings pane with nothing to toggle. Force registration by attempting a throwaway capture first:
   ```ts
   await desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 1, height: 1 } });
   ```
   Then open the pane. This is the single most common first-run bug in screen-capture Electron apps.
3. **The running process keeps the old answer.** The permission decision is cached per process, so granting mid-session changes nothing until relaunch. Detect the flip, offer a restart button, and be aware that closing a window is not quitting — a surviving process still holds the stale answer.
4. **Signature changes look like a new app.** Any change to the signing identity or bundle id and the OS forgets the grant. Pick both at M0. Plan for one unavoidable re-grant on the day you move from a self-signed certificate to a paid one, and put it in that release's notes.

### Identity ladder

| Stage | Signing | First-launch warning | Grant persists across your builds | Auto-update |
|---|---|---|---|---|
| Local dev | Ad-hoc | Yes | No — re-grant every build | No |
| Friends / v0.x | Self-signed cert (free) | Yes, one-time | **Yes** | No |
| Public v1.0 | Developer ID + notarized ($99/yr) | None | Yes | Yes |

### Who signs

**Tanmay is release engineer and project lead.** One certificate, one person, one machine produces every build that anyone else installs.

- Only the release engineer's certificate ever signs a distributable. The second builder develops with ad-hoc signing locally and never produces a build for distribution.
- Consequence to document in `CONTRIBUTING.md`: on a collaborator's machine, every local rebuild changes the signature, so macOS forgets the Screen Recording grant and they re-grant each time. This is expected, not a bug. Don't let anyone "fix" it by weakening the permission flow.
- **Back the certificate up outside the repo** — password manager plus one offline copy. It is a single point of failure: lose it and every user re-grants on the next release.
- The lead has final say on scope and merges, but still opens PRs against a protected `main`. Branch protection includes administrators, per §2.
- Record this as ADR `0006-signing-identity-ownership` so the reason survives the first time a collaborator asks why their build won't distribute.

Self-signed is the right stage for everything up to public launch. Generate the certificate once (Keychain Access → Certificate Assistant → Create a Certificate → Code Signing, self-signed), reference it as `mac.identity` in `electron-builder.yml`, and **back it up outside the repo** — it is your app's identity, and losing it forces every user to re-grant.

### Staying update-capable without shipping updates

Retrofitting any of these later costs your users a re-grant, so do them now even though updates are out of scope:

1. `appId: site.tanmaydesai.miau` — already fixed, never revisited.
2. Consistent signing identity from the first build onward.
3. Conventional Commits and proper `version` bumps from M0.
4. `electron-updater` installed and wired to a `publish` block, with the check behind `config.UPDATES_ENABLED = false`. Dead code path that already exists.
5. Every build emits its update manifest (`latest-mac.yml` and friends) even though nothing uploads it — so the format is proven before you depend on it.

---

## 7. CI/CD, signing, and auto-update

You have no backend and no secrets in the product — the user's key is theirs, stored locally. That removes an entire class of infrastructure. What's left is build and distribution.

**`ci.yml`** — on push and PR: matrix over `ubuntu-latest`, `macos-latest`, `windows-latest` → install, typecheck, lint, unit tests, build (unsigned), E2E on Linux with `xvfb-run`. Plus a `gitleaks` job and `npm audit --audit-level=high`.

**`release.yml`** — on tag `v*`: build signed artifacts on each OS and publish to a GitHub Release.

```yaml
# sketch
on: { push: { tags: ['v*'] } }
jobs:
  release:
    strategy: { matrix: { os: [macos-latest, ubuntu-latest, windows-latest] } }
    runs-on: ${{ matrix.os }}
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 20, cache: npm }
      - run: npm ci
      - run: npx electron-builder --publish always
        env:
          GH_TOKEN: ${{ secrets.GITHUB_TOKEN }}
          CSC_LINK: ${{ secrets.MAC_CERT_P12_BASE64 }}
          CSC_KEY_PASSWORD: ${{ secrets.MAC_CERT_PASSWORD }}
          APPLE_ID: ${{ secrets.APPLE_ID }}
          APPLE_APP_SPECIFIC_PASSWORD: ${{ secrets.APPLE_APP_PASSWORD }}
          APPLE_TEAM_ID: ${{ secrets.APPLE_TEAM_ID }}
          WIN_CSC_LINK: ${{ secrets.WIN_CERT_P12_BASE64 }}
          WIN_CSC_KEY_PASSWORD: ${{ secrets.WIN_CERT_PASSWORD }}
```

**Auto-update** — `electron-updater` pointed at the GitHub Releases feed. `electron-builder` generates the `latest-mac.yml` / `latest.yml` / blockmap files that make it work; publishing to a GitHub Release is the entire "update server." Free, and good enough well past your first thousand users.

- Check on launch and every 6 hours.
- Download in background, install on quit. Never restart the app under the user.
- Show the new version in the console with a "Restart to update" affordance.
- Always test an update *from the previous published version*, never only a fresh install. This is the single most common shipping bug.

**Code signing — the real-world costs**
- **macOS:** Apple Developer Program, ~$99/yr. Without it your DMG is blocked by Gatekeeper and — more importantly — **an unsigned app cannot reliably hold the Screen Recording permission across updates**, which breaks your core feature. Non-optional for this app. You'll need `hardenedRuntime: true` and an entitlements plist; notarization runs in the same electron-builder step.
- **Windows:** an OV certificate (~$200–400/yr) still shows SmartScreen warnings until reputation accrues; EV (~$300–600/yr, hardware token) clears it immediately. Acceptable to ship unsigned on Windows at v0.x with a documented "More info → Run anyway" note in the README.
- **Linux:** AppImage + .deb, no signing needed.

**Release checklist** (`docs/RELEASE.md`): green CI → manual QA checklist per OS → bump version → changelog → tag → CI publishes → download the published artifact on a clean machine and install it → verify auto-update from the previous version → mark the release latest.

---

## 8. Security, explained plainly

Each item, why it matters here, and what "done" looks like.

1. **Process isolation.** `contextIsolation: true`, `sandbox: true`, `nodeIntegration: false`. *Why:* your renderer displays text generated from whatever is on screen, which may include a webpage that contains hostile instructions. With these off, an injection can reach the filesystem. **Done:** a test asserts the flags on every window.
2. **Narrow IPC.** One typed channel list; handlers validate payload shape (Zod) and reject anything unknown. *Why:* IPC is the only door; keep it small and locked.
3. **No `innerHTML` for model output.** *Why:* the model's reply is untrusted input, not your content. **Done:** an ESLint rule bans `dangerouslySetInnerHTML`.
4. **CSP** in every HTML file, `default-src 'self'`, and `will-navigate` / `setWindowOpenHandler` blocking all external navigation. *Why:* stops a compromised renderer from phoning home.
5. **Key at rest in OS-level encryption** (`safeStorage` → Keychain / DPAPI / libsecret). Never in localStorage, never across IPC to the renderer after save. **Done:** you grep for the key in app data and find nothing.
6. **Secrets never enter git.** `gitleaks` in pre-commit and in CI. *Why:* rewriting history after a push is painful and the key is already compromised by then.
7. **Screenshots are memory-only.** No temp files, no cache, no crash dumps containing image data. **Done:** an integration test asserts no file is created during a capture cycle.
8. **Default-deny capture.** Off until explicit consent; blocklist enforced in a single gate; unknown focused window = deny. *Why:* this is the promise your users are actually evaluating.
9. **Visible indicator on every capture.** *Why:* invisible screen capture is the behaviour of spyware. The distinction is transparency, not intent.
10. **Redacted logs.** One `redact()` chokepoint; no image data, no window titles from blocklisted apps, no key fragments.
11. **Dependency hygiene.** Minimal deps, `npm audit` in CI, Dependabot on, Electron kept current — Electron ships Chromium security fixes and a stale Electron is a stale Chromium.
12. **Signed and notarized builds** (§7). *Why:* a user has no other way to know the binary is the code you published.
13. **Published `SECURITY.md` and `PRIVACY.md`.** *Why:* a screen-capture app without a plain-language privacy statement will not be trusted, and reviewers will ask. State: what's captured, when, where it's sent, that it's not stored, what's never captured, and how to turn it off.
14. **Threat model doc** (`docs/THREAT_MODEL.md`). One page: assets (API key, screen content), adversaries (malicious webpage in a captured frame, local malware, a curious co-worker), mitigations, accepted risks. Writing it will catch things this list missed.
