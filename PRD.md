# PRD — Miau

Status: Active · Last updated: 2026-09-12 · Owner: Tanmay Desai (project lead and release engineer) · Contributors: 1 additional student builder

Bundle identifier: **`site.tanmaydesai.miau`** — locked. macOS keys the Screen Recording grant, the settings directory, and the Keychain entry to it. Never change it.

---

## One-liner

Miau is a small cat that lives on your desktop, keeps you company while you work, and occasionally says something useful. Almost everything it does runs locally and costs nothing. It spends an API call only when you ask it to.

---

## Problem

Desktop AI assistants are either a chat window you have to go to, or an always-on screen watcher that burns money and trust in the background. The first is friction; the second is expensive and faintly creepy.

Meanwhile the actual thing that helps during a long work session is mostly not intelligence. It's presence, pacing, and a nudge at the right moment — none of which requires a model at all.

Nothing currently separates those two layers. So you pay model prices for companionship, and you get companionship only when you remember to ask for intelligence.

## Who it's for

Me first, then a handful of friends who work long sessions on a Mac. Not a product for strangers — people who already trust the author, install from a link, and will tell me directly when something is annoying.

## The core idea: three tiers, and gravity pulls downward

The defining architectural constraint. Every feature must declare its tier, and the default configuration keeps the app almost entirely in Tier 0.

| Tier | Runs on | Costs | What lives here |
|---|---|---|---|
| **T0 — Local, no model** | OS signals only: idle time, focused app, window title, time of day | Nothing | Presence, sleep, blink, wake, break nudges, session pacing, streak sense, reacting to app switches. **This is the companion.** |
| **T1 — Local model** | Ollama, small vision model, `keep_alive` unload | RAM only, while loaded | Cheap "what am I looking at" classification, and advice when the user prefers zero cost |
| **T2 — Cloud** | Anthropic API, user's own key | Per call | Actual advice, on explicit request only |

The rule: **a feature gets built at the lowest tier that can deliver it.** If a nudge can be driven by idle time and a window title, it never touches a model. Tier is a required field in every feature issue.

## Goals

**G1 — Feels alive without spending anything.** With no API key and no Ollama installed, Miau is still worth keeping on screen: it blinks, sleeps when you're away, wakes when you return, reacts when you switch apps, and nudges you after long unbroken stretches. T0 is a complete product on its own.

**G2 — Advice is deliberate, not ambient.** Vision calls happen when the user clicks the cat. No background screen polling in the default configuration. The user can always tell a frame was taken.

**G3 — Cost is visible and bounded.** A running total and a hard daily cap, both in the console. A normal day of use should be comfortably affordable, and the user should never have to guess what it cost.

**G4 — Local-first is real, not a checkbox.** If Ollama is present, T1 handles screen understanding and cloud is an upgrade, not a default. RAM is released between calls rather than held all day.

**G5 — Trustworthy by construction.** Nothing captured is ever written to disk. Capture is off until explicitly enabled. Blocklisted apps are never captured. Every privacy claim in the docs points at a source file.

**G6 — A friend can install it without asking me a question.** Download, drag to Applications, open, grant one permission, restart, done.

## Non-goals (v1)

- **Not a chat window.** One question in, one short bubble out. No threads, no follow-ups, no conversation history.
- **Not always-watching.** No background capture loop in the default config. The slow heartbeat exists but ships off.
- **Not listening or reading input.** No audio, no clipboard, no keystrokes, no browser history, no file access.
- **Not a productivity tracker.** No time logs, no scores, no streaks-as-guilt, no reports, no dashboards.
- **No accounts, no backend, no telemetry, no analytics.** There is no server. There is nothing to sign into.
- **Not a general assistant.** It doesn't do tasks, open apps, click things, or write code.
- **No agent behaviour.** It never acts on your computer. It looks and it talks.
- **Not multi-platform in v1.** macOS only. Windows and Linux branches stay isolated so they *can* be added, but they aren't tested or shipped.
- **No App Store, no landing page, no marketing, no growth.** A GitHub Releases link is the whole distribution plan.
- **No custom model training, no fine-tuning, no RAG over your files.**
- **No mobile, no web, no companion sync.**

If a feature request doesn't fit above, it needs a new entry here saying so, or a deliberate decision to move the line.

## Scope for v1

**In (T0):** sprite animation with idle/blink/sleep/wake/thinking/talking/dragged/error states · drag to position, persisted · sleeps on system idle, wakes on activity · reacts to focused-app changes · break nudge after a configurable unbroken stretch · tray menu · global pause · launch at login · multi-display aware.

**In (T1/T2):** click for advice · provider choice with Ollama detection · `keep_alive` RAM release · capture gate with blocklist · visible capture indicator · consent on first use · daily cap and cost meter · activity log.

**Deferred, explicitly:** rolling memory across captures · local OCR instead of vision · streaming into the bubble · mood system · skins · sound · auto-update shipping (infrastructure stays in place, switched off) · Windows and Linux.

## Success metrics

Measured on me and on however many friends actually install it — this is a small-N product and the metrics should be honest about that.

| | Target |
|---|---|
| I keep it running | Present on my desktop most working days a month after v1 |
| T0 carries its weight | Miau stays enjoyable for a full day with capture disabled |
| Cost | A typical day stays inside a daily cap I set once and then stop thinking about |
| Idle footprint | Negligible CPU when nothing is happening; RAM measured and recorded at M8, then treated as a regression budget |
| Local RAM discipline | Model memory released within ~60s of a T1 call |
| Install | A friend goes from link to working cat with zero questions to me |
| Trust | Zero instances of a capture occurring while paused, blocklisted, or unconsented |
| Permission durability | The grant survives my rebuilds — never a "why do I have to allow this again" message |

## Risks

| Risk | Mitigation |
|---|---|
| T0 turns out to be boring and everything drifts to T2 | Build and live with T0 alone for a week at M2 before any model is wired in |
| Vision cost creeps as the habit forms | Hard daily cap, visible meter, explicit-click-only default |
| Local model RAM makes the machine unpleasant | `keep_alive` unload, RAM floor check, single-flight queue |
| macOS permission friction kills first run | M4.5 exists specifically for this; permission is requested *after* the cat is already alive |
| Signing identity changes and everyone re-grants | Identity locked at M0; the self-signed → Developer ID move, if it ever happens, is a documented one-time cost |
| Scope sprawl from an agent-driven build | Non-goals above; every issue declares its tier |
| A cute pet that nags becomes something you resent | Nudges are gentle, dismissible, capped in frequency, and off by default |

## Open questions

1. What exactly does the break nudge key off — unbroken focus time, time since last idle, or time of day? Decide by M2 with real data from my own use.
2. Does the cat have a voice/personality in its wording, or is it plain and short? Affects the vision prompt; decide before M4.
3. Is T1 good enough to be the default advice tier, or is local vision quality too weak to be worth the RAM? Measure at M6, then pick the default.
4. What's the right daily cap number? Set it empirically after a week at M4.
5. Do friends want the heartbeat capture on, or does explicit-click-only cover it? Ask after they've used it.

---

## Decisions this PRD locks in

Write these as ADRs before M0:

- **0001** Electron over Tauri
- **0002** Bring your own API key — no backend, no key custody
- **0003** No telemetry, no analytics, no crash reporting that carries user data
- **0004** Three-tier feature model, gravity downward — T0 by default
- **0005** macOS first, platform branches isolated behind interfaces
- **0006** Signing identity ownership — single release engineer, single certificate
- **0007** Repo governance — personal repo with a collaborator, protected `main`, PRs for everyone including the lead
