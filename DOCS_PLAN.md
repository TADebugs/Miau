# Documentation Plan — Miau

What to write, when, which standard to follow, and what "done" looks like. Companion to `BUILD_PLAN.md`.

---

## 1. The honest list

Which artifacts earn their keep for a solo open-source desktop app, and which are theatre.

| Artifact | Tool | When | Verdict |
|---|---|---|---|
| **PRD** (problem, users, goals, non-goals, success metrics) | Markdown in `docs/` | Before M0 | **Essential.** The non-goals section is what stops feature creep at M6. |
| **ADRs** — one short file per irreversible decision | Markdown, `docs/adr/` | As you go | **Essential.** "Why Electron not Tauri", "why no telemetry", "why BYO key". Future-you and every contributor asks these. |
| **Architecture + sequence + state diagrams** | Mermaid, inside the repo | M0–M2 | **Essential.** Text-based, so it version-controls, diffs in PRs, renders natively on GitHub, and the agent can edit it. Three diagrams: component layout, capture→LLM→bubble sequence, cat state machine. |
| **Threat model** | Markdown, one page | Before M5 | **Essential for this app.** You're shipping something that reads people's screens. |
| **PRIVACY.md + SECURITY.md** | Markdown | Before first public release | **Essential.** Non-negotiable for a screen-capture tool. |
| **README with GIF** | Markdown | Before release | **Essential.** The animated GIF of the cat is your entire marketing. |
| **CHANGELOG** | Auto-generated from Conventional Commits | M8 | **Essential**, and free if you commit properly. |
| **UI design file** | Figma (free tier) | Before M3 | **Worth it**, scoped: just the console panel, ~4 screens. Don't design the cat in Figma. |
| **Sprite/asset production** | Aseprite ($20) | After M2 works | **Worth it.** Purpose-built for sprite sheets, exports the strip + JSON directly. |
| **Icon set** | `.icns` / `.ico` / `.png` from one 1024px source | M7 | Required for packaging. |
| **Landing page** | One static page, GitHub Pages | At v1.0 | **Worth it.** Download buttons + the GIF + privacy statement. |
| **Project board** | GitHub Projects | M0 | **Worth it** — issues link to commits and PRs automatically. |
| **Issue/PR templates, CONTRIBUTING, LICENSE, CODE_OF_CONDUCT** | `.github/` | Before public | Cheap, signals seriousness. MIT or Apache-2.0. |
| **Test plan + per-OS manual QA checklist** | Markdown | M8 | **Essential.** Some things only fail on real hardware. |
| **Release runbook** | Markdown | M9 | **Essential.** You'll forget the notarization step otherwise. |

**Explicitly skipped:** Canva for UI (it's a marketing tool — use it only for a launch banner), draw.io/Google Drawings (Mermaid covers it and lives in the repo), Notion/Confluence spec hub (docs away from code go stale), personas, journey maps, OKRs, and user research (you are the user; revisit at real traction).

---

## 2. Standards that apply to every doc

1. **Docs live in the repo.** If it describes the system, it's a `.md` file next to the code and it changes in the same PR as the code it describes. Nothing about how the software works lives in a design tool or a note-taking app.
2. **One page unless proven otherwise.** A doc nobody re-reads is worse than no doc, because it lies with authority.
3. **Every doc opens with a one-line "what this is and who it's for."**
4. **Write for a stranger at 2am.** No internal shorthand, no unexplained acronyms.
5. **Date and status.** Every non-README doc carries `Status: Draft | Active | Superseded` and `Last updated: YYYY-MM-DD`.
6. **Decisions are append-only.** Never edit an ADR to reflect a changed mind — write a new one that supersedes it. The history is the value.
7. **Diagrams are text.** Mermaid, in fenced ` ```mermaid ` blocks, inside the doc they explain. No exported PNGs of diagrams — they desync within a month.
8. **A doc is not done until someone who isn't you could act on it.** For a solo project, the proxy: paste it into a fresh agent session with no context and see if it produces the right thing.
9. **`docs/` gets a `README.md` index** listing every doc and one line on what it's for.

Repo layout for docs:

```
docs/
├─ README.md            # index
├─ PRD.md
├─ ARCHITECTURE.md      # contains all three Mermaid diagrams
├─ THREAT_MODEL.md
├─ TESTING.md
├─ RELEASE.md
├─ DESIGN.md            # links to Figma, asset specs, sprite conventions
└─ adr/
   ├─ README.md         # table of all ADRs + status
   ├─ 0001-electron-over-tauri.md
   ├─ 0002-bring-your-own-api-key.md
   └─ 0003-no-telemetry.md
```

---

## 3. Order of operations

| Phase | Write these |
|---|---|
| Before any code | `PRD.md`, ADR-0001/0002/0003, `LICENSE`, `README` stub, project board |
| M0–M2 | `ARCHITECTURE.md` with all three diagrams, `CLAUDE.md`, `docs/README.md` |
| Before M3 | Figma console screens, `DESIGN.md` |
| Before M5 | `THREAT_MODEL.md`, first draft of `PRIVACY.md` |
| M7 | Icon set |
| M8 | `TESTING.md`, `CHANGELOG` automation, `.github/` templates, `CONTRIBUTING.md` |
| M9 | `RELEASE.md`, `SECURITY.md`, final `PRIVACY.md`, README GIF, landing page |

---

## 4. Per-artifact: standard, steps, template

### 4.1 PRD

**Standard:** Amazon-style working-backwards, trimmed. Problem before solution; non-goals are a first-class section, not a footnote.

**Steps**
1. Write the problem statement without naming a solution. If you can't, you don't have a problem yet.
2. Write the non-goals *second*, before features. This is the whole point of the document.
3. Define success as something you can observe in three months.
4. List features as user-visible outcomes, not implementation ("the cat sleeps when I'm away", not "powerMonitor polling").
5. Revisit at M6 and again at M9. Anything you added that isn't in here either gets added deliberately or cut.

```markdown
# PRD — Miau
Status: Active · Last updated: YYYY-MM-DD

## One-liner
A minimal desktop companion that watches your screen when you ask it to and gives short, useful advice — with a cat you'd actually want on your desktop.

## Problem
...

## Who it's for
...

## Goals
G1 ...   G2 ...   G3 ...

## Non-goals (v1)
- Not a chat window. One-shot advice in a bubble only.
- Not always-listening. No audio, no clipboard, no keystrokes.
- No accounts, no backend, no telemetry.
- Not a productivity tracker. No time logs, no scores, no reports.
- No mobile, no web version.

## Success metrics
- A stranger installs and reaches first useful advice in under 3 minutes.
- Idle RAM under X MB; local-model RAM released within 60s of use.
- Zero reported incidents of capture occurring while paused or blocklisted.

## Risks
- Vision API cost per user · Local model RAM on 8GB machines · macOS permission friction · Trust in a screen-reading app

## Open questions
...
```

**Done when:** the non-goals list has at least five entries and one of them hurts to write.

---

### 4.2 ADRs

**Standard:** Michael Nygard's format. Numbered, immutable, one decision each, ~one page.

**Steps**
1. Write one the moment a decision is expensive to reverse — stack, distribution model, data policy, licence.
2. `NNNN-kebab-title.md`, four digits, never reused.
3. Status starts `Proposed`, becomes `Accepted` when you act on it.
4. Changed your mind? New ADR with `Supersedes: 0004`; edit the old one's status to `Superseded by 0011` and nothing else.
5. Keep `docs/adr/README.md` as a table: number, title, status, date.

```markdown
# 0001. Electron over Tauri
Status: Accepted · Date: YYYY-MM-DD

## Context
Need a transparent, always-on-top, click-through overlay window plus a settings
window, on macOS/Windows/Linux. Existing skills are React/TypeScript. Most of the
code will be agent-generated, so ecosystem maturity and training-data density matter.

## Decision
Electron.

## Consequences
+ Click-through transparent overlays are well-trodden; huge ecosystem.
+ Single language across main and renderer.
− ~150MB bundle vs ~5MB for Tauri.
− Larger attack surface; requires strict sandbox/contextIsolation discipline (see THREAT_MODEL).
− Higher idle memory; must be measured against the PRD target.

## Alternatives considered
Tauri — rejected: Rust unfamiliarity plus fiddlier click-through on Linux.
Python + Qt — rejected: sprite animation and packaging both worse.
```

First three to write: **0001** stack, **0002** bring-your-own-key (no backend, no key custody), **0003** no telemetry.

**Done when:** anyone asking "why did you build it this way?" can be answered with a link.

---

### 4.3 Diagrams

**Standard:** C4 levels 1–3 in spirit — show containers and components, never every class. Three diagrams, all in `ARCHITECTURE.md`, all Mermaid.

**Steps**
1. Draw component layout at M0, before the code exists. It's the spec you hand the agent.
2. Draw the capture sequence at M4, before wiring the request path.
3. Draw the state machine at M2, *before* writing `catMachine.ts` — the diagram is the test plan.
4. Rule: **if a PR changes the shape of the system, the same PR updates the diagram.** Put it in the PR template as a checkbox.
5. Label trust boundaries on the component diagram. It becomes half your threat model for free.

**(a) Components**

```mermaid
flowchart TB
  subgraph Main["Main process (privileged)"]
    IPC[IPC handlers<br/>validated + allowlisted]
    GATE[canCapture gate]
    CAP[Capture + downscale]
    LLM[Provider interface]
    ANT[Anthropic provider]
    OLL[Ollama provider]
    STORE[(electron-store<br/>+ safeStorage)]
    IDLE[powerMonitor]
  end
  subgraph Pre["Preload"]
    BRIDGE[contextBridge<br/>window.api]
  end
  subgraph Rend["Renderers (sandboxed)"]
    CONSOLE[Console window]
    CAT[Companion window<br/>sprite + bubble]
  end
  CONSOLE <--> BRIDGE
  CAT <--> BRIDGE
  BRIDGE <--> IPC
  IPC --> GATE --> CAP --> LLM
  LLM --> ANT
  LLM --> OLL
  IPC <--> STORE
  IDLE --> IPC
  ANT -->|HTTPS| CLOUD[(Anthropic API)]
  OLL -->|localhost:11434| LOCAL[(Ollama)]
```

**(b) Capture sequence**

```mermaid
sequenceDiagram
  actor U as User
  participant C as Cat (renderer)
  participant M as Main
  participant G as canCapture
  participant P as Provider
  U->>C: click cat
  C->>M: ipc: requestAdvice
  M->>G: check gate
  alt blocked
    G-->>M: deny(reason)
    M-->>C: state=error, reason
    C-->>U: shush emote + reason
  else allowed
    M->>C: state=thinking
    M->>M: capture, downscale, encode (memory only)
    M->>P: advise(image, prompt)
    P-->>M: text
    M->>M: drop image buffer
    M-->>C: state=talking, text
    C-->>U: bubble
  end
```

**(c) Cat state machine**

```mermaid
stateDiagram-v2
  [*] --> idle
  idle --> blink: random timer
  blink --> idle
  idle --> sleeping: idle threshold
  sleeping --> waking: user activity
  waking --> idle
  idle --> thinking: REQUEST_START
  thinking --> talking: REQUEST_SUCCESS
  thinking --> error: REQUEST_ERROR
  talking --> idle: bubble dismissed
  error --> idle: after ERROR_DISPLAY_MS
  idle --> dragged: DRAG_START
  dragged --> idle: DRAG_END
```

**Done when:** all three render on GitHub and `catMachine.ts`'s transitions match diagram (c) exactly.

---

### 4.4 Threat model

**Standard:** STRIDE, lightly. One page. Assets → adversaries → mitigations → **accepted risks**.

**Steps**
1. List assets: the user's API key, screen contents, window titles, their trust.
2. For each trust boundary on the component diagram, ask the six STRIDE questions and keep only the answers that apply.
3. Map every mitigation to a real file or test. A mitigation with no code reference is a wish.
4. Write the accepted-risks section honestly — it's what makes the doc credible.
5. Re-read it at M5 and at M9.

```markdown
# Threat Model
Status: Active · Last updated: YYYY-MM-DD

## Assets
A1 User's API key · A2 Screen contents in transit · A3 Window titles in logs · A4 User trust

## Trust boundaries
TB1 renderer ↔ preload/main · TB2 app ↔ Anthropic API · TB3 app ↔ localhost Ollama
TB4 captured pixels ↔ hostile content rendered inside them

## Threats & mitigations
| ID | Threat | STRIDE | Mitigation | Where |
|----|--------|--------|-----------|-------|
| T1 | Hostile text in a captured frame steers model output into an injection | Tampering | Output rendered as text only; no tool use; no shell; no eval | `renderer/companion/Bubble.tsx`, eslint rule |
| T2 | Compromised renderer reads the API key | Info disclosure | Key never leaves main; renderer only ever sees `hasKey` + last4 | `main/storage/keys.ts` |
| T3 | Capture of a password manager or banking window | Info disclosure | Default-deny gate + blocklist; unknown window = deny | `main/capture/canCapture.ts` + tests |
| T4 | Screenshots recoverable from disk | Info disclosure | Memory-only; buffer dereferenced post-request; asserted in test | `tests/integration/no-disk-writes.test.ts` |
| T5 | Key leaked into git | Info disclosure | gitleaks pre-commit + CI | `.husky/pre-commit`, `ci.yml` |
| T6 | Malicious/compromised dependency | Tampering | Minimal deps, audit in CI, Dependabot, lockfile committed | `ci.yml` |
| T7 | Tampered binary distributed as ours | Spoofing | Signed + notarized releases; checksums published | `release.yml` |
| T8 | Silent capture perceived as spyware | Repudiation / trust | Visible indicator on every capture; activity log; global pause | `catMachine`, console |

## Accepted risks
- Local malware with user privileges can read anything we can. Out of scope.
- Screen contents are sent to a third-party API when cloud mode is on. Disclosed in PRIVACY.md; local mode exists as the alternative.
- Window-title detection is imperfect on Linux; we deny on uncertainty, which will cause false negatives.
```

---

### 4.5 PRIVACY.md and SECURITY.md

**Standard:** plain language, no legalese, structured the way a GDPR notice is (what / when / where / how long / how to stop) without pretending to be one.

**PRIVACY.md steps**
1. State in the first two sentences that there is no backend and no account.
2. Answer, in this order: what's captured, **when exactly** it's captured, where it's sent, how long it's kept (nowhere, zero), what's never captured, how to turn it off, what changes in local mode.
3. Include the blocklist defaults verbatim.
4. Every sentence must be verifiable in the source. Link the file for each claim — that's the difference between a privacy policy and a privacy *proof*.
5. Link it from the README, the console window's first-run consent modal, and the landing page.

**SECURITY.md steps**
1. Follow GitHub's expected format so the "Report a vulnerability" button works.
2. State supported versions, how to report privately (GitHub Security Advisories, not public issues), and a response-time commitment you can actually meet — 7 days is fine.
3. Enable private vulnerability reporting in repo settings.

**Done when:** a skeptical reader can verify each privacy claim against a linked source file in under five minutes.

---

### 4.6 README

**Standard:** Standard Readme / awesome-readme conventions. Hero GIF before prose.

Order, strictly:
1. Name + one-line description
2. **The GIF** (record with Kap on macOS / ScreenToGif on Windows, under 5MB, loop it)
3. Badges: CI, latest release, licence
4. Download buttons per OS
5. Install + first-run (including the macOS Screen Recording restart step, and the Windows SmartScreen note while unsigned)
6. **Privacy in three bullets**, with a link to the full doc — this high up, deliberately
7. Bring your own key / local mode
8. Configuration
9. Build from source
10. Contributing, licence

**Done when:** someone can go from landing on the page to a running cat without opening any other doc.

---

### 4.7 CHANGELOG

**Standard:** Keep a Changelog + Semantic Versioning, generated from Conventional Commits.

**Steps**
1. Commit format enforced by `commitlint` in the husky hook from day one — retrofitting is not possible.
2. `feat:` → minor, `fix:` → patch, `feat!:` or `BREAKING CHANGE:` → major. Pre-1.0, stay on 0.x and bump minor for features.
3. Wire `release-please` (or `changesets`) in `release.yml` — it opens a PR with the version bump and changelog entry; merging it tags the release, which triggers the build.
4. Never hand-edit past entries.

**Done when:** you tag a release and the changelog wrote itself.

---

### 4.8 Figma (console UI)

**Standard:** one file, three pages — `Foundations`, `Screens`, `States`. Scope is the console window only.

**Steps**
1. Foundations first: 8pt spacing grid, type scale (4 sizes max), colour tokens including both light and dark, since a desktop app must follow the OS theme.
2. Design at the real window size (800×600), not on an artboard that flatters it.
3. Screens: First-run consent · Setup (key/provider) · Status (steady state) · Settings (cadence + blocklist) · Activity log.
4. **States page is mandatory** — empty, loading, error, permission-denied, offline, paused. Most bugs in M3–M5 are missing states, and designing them is cheaper than discovering them.
5. Name layers as components you'll actually build. The agent will read your screenshots.
6. Export tokens into `src/renderer/theme.ts` as the single source of truth; never let CSS drift from the design file.
7. **Don't design the cat here.** Sprites are pixel art; Figma is the wrong grid.

**Done when:** every screen has all six states drawn, and the token values exist in code.

---

### 4.9 Sprites (Aseprite)

**Standard:** fixed canvas, fixed anchor, horizontal strips, exported with JSON metadata.

**Steps**
1. Lock the canvas at 128×128 (or 64×64 at 2× for crispness) and never vary it — the CSS depends on a constant frame size.
2. Keep the cat's feet anchored to the same baseline in every frame, or it'll jitter between states.
3. One `.aseprite` source per state, all in `assets/sprites/src/` and committed. Export strips to `assets/sprites/`.
4. Export horizontal strip + JSON (Aseprite does both in one dialog). Frame count and fps go straight into `config.ts`.
5. Naming: `cat_<state>_<frames>f.png` → `cat_idle_6f.png`. The frame count in the filename catches mismatches during review.
6. Minimum viable set for M2: idle (4–6f), blink (2–3f), sleep (4f, slow), thinking (4f). Add talking, shush, shrug, happy, error later.
7. Transparent background, no baked shadow, no anti-aliased edges if you want the pixel look to survive scaling.
8. Record `DESIGN.md` with the canvas size, baseline rule, naming convention, and palette so future sprites match.

**Done when:** dropping a new state's PNG in and adding one config entry is all it takes to ship a new emote.

---

### 4.10 Icons

**Steps:** one 1024×1024 master PNG → `electron-icon-builder` or `icon-gen` generates `.icns`, `.ico`, and the PNG set. Test legibility at 16×16 — most cute icons turn to mush. macOS tray icons must be monochrome template images (`iconTemplate.png` + `@2x`) or they'll look wrong in dark mode.

---

### 4.11 Landing page

**Standard:** one static page on GitHub Pages, no framework.

Sections: hero GIF + tagline · three download buttons with OS auto-detect · "What it does" in three bullets · **"What it never does"** in three bullets · privacy link · GitHub link. Point the OS detection at the GitHub Releases API so download links auto-update with every release. Publish SHA-256 checksums next to the downloads.

---

### 4.12 GitHub scaffolding

**Steps**
1. **LICENCE first** — before the first public push. MIT for maximum adoption; **Apache-2.0 if you want the explicit patent grant**, which matters more here since you may want this on a résumé and in a portfolio with clean provenance.
2. `CONTRIBUTING.md`: setup, branch naming, commit format, how to run tests, what gets rejected (anything weakening the security flags in `CLAUDE.md`).
3. Issue templates as YAML forms, not markdown — forms force OS, app version, and repro steps, which halves triage time.
4. PR template with checkboxes: tests pass · diagram updated if shape changed · no new deps · no security flags touched · changelog-worthy commit message.
5. `CODE_OF_CONDUCT.md`: Contributor Covenant 2.1, unmodified.
6. Enable: branch protection, Dependabot, secret scanning, private vulnerability reporting.

---

### 4.13 TESTING.md

**Standard:** the automated strategy is code; this doc is the **manual** checklist for things only real hardware reveals.

**Steps**
1. Structure as a checklist per OS, run before every release, copy-pasted into the release issue and ticked.
2. Cover: fresh install on a clean VM · permission grant · permission *denial* · sleep/wake · monitor unplug while cat is on it · offline · invalid key · key revoked mid-session · Ollama stopped mid-session · low-RAM machine · update from previous published version.
3. Every bug found in the wild adds a line here, permanently. That's how the checklist earns its length.
4. Note which cases are automated so you don't duplicate effort.

---

### 4.14 RELEASE.md

**Standard:** a runbook — numbered, imperative, no prose. Written so a tired person at 1am can follow it exactly.

```markdown
# Release runbook
1. `main` green on CI.
2. Run TESTING.md checklist on macOS, Windows, Linux. Paste results into the release issue.
3. Merge the release-please PR (bumps version + changelog).
4. Confirm the tag triggered release.yml; watch all three matrix jobs.
5. Verify macOS notarization succeeded: `spctl -a -vvv -t install <path>.app`
6. Download each artifact from the Release page on a clean machine. Install. Launch.
7. Verify auto-update FROM the previous published version, not from a dev build.
8. Publish checksums. Mark release as latest.
9. Post-release: confirm the update actually reached an existing install within 6h.

## Rollback
- Mark the release as pre-release (removes it from the update feed).
- Publish a patch; never delete or move a published tag.
```

---

## 5. Agent prompt for generating the doc set

```
Read docs/PRD.md and docs/ARCHITECTURE.md, then draft <DOC NAME> following the
standard and template in docs/DOCS_PLAN.md section <N>.

Rules:
- Under one page unless the template says otherwise.
- Every claim must be checkable against a file in this repo. Where you make a claim
  about behaviour, cite the source file path. If the code doesn't exist yet, mark
  it TODO(path) rather than asserting it.
- No marketing language, no hedging, no filler sections.
- Include the Status and Last updated lines.
- After drafting, list anything in the template you could NOT fill in and why.
```

That last instruction is the important one. A doc quietly padded with plausible-sounding content is worse than a doc with visible gaps.
