# Engineerus Quest V12 — Phase 2: shell + Dashboard

Branch `claude/eq-redesign-v12` · worktree `C:\Users\danii\.claude-worktrees\engineerus-redesign`.
Builds on Phase 1 (`531b9b3`). `App.tsx`, the navigation registry, auth, API clients, backend, Supabase and every legacy module are unchanged. V12 plugs into the existing DEV-only presentation slots (`ApplicationChrome`: Header, Sidebar, BottomNav, Footer, Dashboard).

## Open

```powershell
$env:VITE_SUPABASE_URL='http://127.0.0.1:5312'; $env:VITE_SUPABASE_PUBLISHABLE_KEY='v12-local-fixture-publishable-key'; $env:VITE_API_URL=''
& 'C:\Users\danii\.codex\toolchains\engineerus-node-24.18.0-npm-11.16.0\node-v24.18.0-win-x64\node.exe' .\node_modules\vite\bin\vite.js --host 127.0.0.1 --port 5312 --strictPort
```

- App with V12 shell: `http://127.0.0.1:5312/v12-app-preview.html`
- With localhost QA fixtures (synthetic data, external network blocked): add `?fixture=user|guest|admin&dashboardState=returning|new|loading|error`, plus `&progress=1` for a synthetic in-progress gamification state. Add `&theme=dark` to override the theme for one view; nothing is saved.
- Design-system showcase: `http://127.0.0.1:5312/v12-preview.html`

The synthetic Supabase settings exist only in that PowerShell session; `.env` is never written. The interface language uses the app's existing selector; `lang=` only localizes fixture data.

## What changed

- **Route map:** `docs/design/v12-route-map.md` and `src/design/v12/app/routeMap.ts`. All 11 destinations, the `/admin` rule and five Tutor modes are mapped. The mobile bar has exactly four tabs, Home · Quests · Tutor · More, as approved; Learning & books is in the sidebar, More and the command menu.
- **Shell** (`src/design/v12/app/`):
  - Header: brand, location ("group / page"), demo disclosure, language menu, theme, feedback, account.
  - Sidebar from the registry, with a search field.
  - Ctrl/⌘ K command menu (combobox + listbox).
  - Mobile tab bar and "More" bottom sheet.
  - Themed footer wrapper, with the original markup and content kept.
  - Theme preference stored under `engineerus:ui:v12:theme`.
- **Dashboard** (`src/design/v12/dashboard/`) rebuilt on V12 components:
  - continue card, recent work, active quests from real gamification (or the catalogue), engineering tools, progress with level bar and streak, learning goal from quest chains, beta onboarding, and an XP/achievements disclosure.
  - Data rules are V11's, extracted into the pure `buildDashboardModel`.
  - All loading, empty, error and guest states are covered.
- **Owner review fixes from Phase 1:**
  - All touch controls are at least 44 px under `pointer: coarse`.
  - Diagram labels compensate for scale, staying at least 12.5 px down to 320 px.
  - The Tutor hints trigger is sticky on mobile.
  - A RU/KK/EN glossary (`src/design/v12/glossary.ts`) fixes terminology: KK roller = "жылжымалы тірек", pin = "топсалы тірек", and Latin A/B labels everywhere.

## Dark theme and legacy pages

The shell, footer and Dashboard are fully themed. Pages that are not migrated yet (Quests, Learning, Tutor and the rest) keep their current light design inside the dark chrome until their own phase. Their layout geometry (64 px header, 1024 px breakpoint, 4.85 rem bottom bar) is unchanged, so the Tutor workspace still fits.

## Verification

Results live in `build/v12-validation/` (ignored): `phase2-final/` screenshots, `audit-phase2.json`, `final/` logs, `capture.mjs`, `audit.mjs`.

Rollback: open `/` (legacy) or stop using `v12-app-preview.html`. To remove Phase 2 source, revert the Phase 2 commit on this branch.
