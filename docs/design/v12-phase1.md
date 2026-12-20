# Engineerus Quest V12 — Phase 1: design system

Branch `claude/eq-redesign-v12` in `C:\Users\danii\.claude-worktrees\engineerus-redesign`.
Base: snapshot `b2e2226` of the Codex V11 work (parent `27a0c2a`). Phase 1 adds a design system and a DEV-only showcase. No application module, backend, Supabase, auth or API contract is changed.

## Open the showcase

```powershell
& 'C:\Users\danii\.codex\toolchains\engineerus-node-24.18.0-npm-11.16.0\node-v24.18.0-win-x64\node.exe' .\node_modules\vite\bin\vite.js --host 127.0.0.1 --port 5312 --strictPort
```

Then open `http://127.0.0.1:5312/v12-preview.html` (optional `?theme=light|dark&lang=ru|kk|en`). Theme and language live in the URL only; nothing is stored. The entry refuses to start outside DEV or off localhost, and `index.html`/production builds never reference it.

## Structure

| Path | Purpose |
|---|---|
| `src/design/v12/tokens.css` | Scale tokens (type, space, radius, motion, size) and semantic colour tokens for light and dark, all under `[data-eq-v12][data-theme]` |
| `src/design/v12/base.css` | Font faces (`EQV12 Sans` = bundled Noto Sans 400/600), scoped reset, typography roles, focus ring, reduced motion, coarse-pointer sizes, blueprint motif |
| `src/design/v12/components.css` | Styles for the core components |
| `src/design/v12/learning.css` | Formula, answer input, feedback, solution steps, Tutor hints, quest card, diagram primitives |
| `src/design/v12/ui/*.tsx` | React components (exported from `ui/index.ts`) |
| `src/design/v12/showcase/*` | DEV-only showcase page, copy (RU/KK/EN) and entry |
| `v12-preview.html` | Showcase HTML entry (noindex) |
| `tests/design-system-v12.test.ts` + `tests/fixtures/design-system-v12.cases.tsx` | Focused tests |

Components: Button, IconButton, Kbd · Card, Panel, ListRow, List, Divider · Badge, StatusIndicator, Avatar · Tabs/TabPanel, SegmentedControl · Input, Textarea, Select, Checkbox, Switch · Dialog, Sheet · DropdownMenu · Tooltip · Alert, Toast (provider + hook) · ProgressBar, ProgressRing, StepProgress · EmptyState, LoadingState, Skeleton/SkeletonList, ErrorState, Spinner · PageHeader, Breadcrumbs, StatTile, NavSection/NavItem, TabBar · BrandLogo, BrandMark · ThemeRoot.
Learning (Brilliant side): Formula, parseDecimal, AnswerInput, AnswerFeedback, SolutionStep(s), TutorHintPanel, QuestCard. Diagram primitives: EngDiagram, Beam, PinnedSupport, RollerSupport, PointLoad, DimensionLine, Axes, DiagramLabel.

Rules: components consume tokens only (the single exception is the white plate behind the official logo). Learning components are presentation only: they never grade, call an API or decide progress; callers pass state from an existing verified source.

## Foundations

- Primary technology blue `#245BDB` (light) / `#2F67E8` (dark) — not Tailwind `#1D4ED8`; greys are a custom blue-grey scale, not Tailwind slate/gray/zinc/neutral (tested).
- Reward/XP orange and AI Tutor teal each have a text shade and a fill shade per theme.
- Card, panel and control boundaries use `--v12-border-boundary` (≥ 3:1 against canvas, surface, raised and sunken). Subtle `--v12-border` is reserved for internal dividers.
- Type: Display 32/40, Title 24/32, 20/28, 16/24, Body L 16/26, Body 14/22, Label 13/20, Caption 12/16, Overline 12/16. Minimum 12 px everywhere, including sub/superscripts (`max(0.72em, 0.75rem)`) and diagram text (15 units, ≥ 12 px at ≥ 290 px wide).
- Spacing on a 4 px grid (plus 2/6/10). Controls 32/36/44 px, raised to 40/44/48 on coarse pointers. Radii 4/6/8/12/16. Four elevation levels; dark theme adds a 1 px top highlight.
- Focus: 2 px ring in `--v12-focus`, 2 px offset. Motion tokens collapse to 0 under `prefers-reduced-motion`.

## Logo

Only one official asset exists (`public/brand/engineerus-logo-transparent.png`); its wordmark is dark grey and unreadable on navy. `BrandLogo` shows the full official artwork on a light plate. `BrandMark` crops the same file to its gear symbol with CSS (no pixels altered or redrawn) and sets the product name as live text. A proper dark-mode wordmark asset would still be preferable if the owner can supply one.

## Validation (2026-12-16)

Portable Node 24.18.0 / npm 11.16.0. `npm ci --ignore-scripts` from the unchanged lockfile. Local Chrome over DevTools for screenshots; no Playwright or other packages installed.
Results and logs: `build/v12-validation/` (ignored): `baseline/`, `final/`, `contrast.json`, `screenshots-final/`, `capture.mjs`, `network-guard.cjs`.

Rollback: the showcase is opt-in; deleting `src/design/v12`, `v12-preview.html`, the two V12 test files, this document and the V12 block of `@source not` lines (keep docs exclusions in step with any new V12 document) in `src/index.css` restores the snapshot exactly.
