# Dashboard V11 — focused polish review

Date: 2026-12-15. Branch codex/linear-brilliant-v11-p0; baseline HEAD 27a0c2a9d690566a12c11548e66b1cf6d8604449. Worktree C:/Users/danii/.codex/worktrees/linear-brilliant-v11-p0/dependency-remediation-clean.

This is a refinement of the approved Dashboard, not a new concept. Layout architecture, palette, logo, semantic tokens, typography family, navigation IDs/handlers, APIs and data adapters remain unchanged.

## Review modes

Normal owner review: /p1-preview.html?fixture=user&lang=ru&dashboardState=returning

A calm localized demo notice remains in the Header across navigation. Dashboard subtitle explicitly says that the example is not connected to a real account; the misleading mock-mode "Your account data" caption is not rendered. Demo profile names/titles and fixture question text are localized. RU review contains natural Russian text rather than QA English strings. Technical QA labels and the public request-metadata handle are absent in normal review.

Explicit technical mode: append &debug=1. It requires an explicit valid fixture on localhost DEV. Only then is the diagnostic QA badge created and __v11QaCalls exposed (path/method metadata only, no credentials). Production/non-local/no-fixture contexts cannot activate it. Demo notice remains, so debug data is not presented as a real account.

Review context is captured per document, without storage or routing changes. This preserves disclosure when existing in-memory /admin navigation drops URL query parameters. A full reload of / or /admin still uses legacy behavior, as documented in P1. HMR/source edits require reloading the explicit preview URL during development.

lang chooses the fixture language; UI language continues to use the existing selector and stored preference. Real user messages are never translated or replaced. No server/account data was edited: fixtureCopy supplies only synthetic localhost responses with the unchanged DTO structure and IDs.

## Visual changes

- Activity title remains the strongest content heading; previous attempt has a readable 15px desktop excerpt (14px mobile), separate 13px label and tighter internal padding.
- Next step uses an explicit revision instruction, rather than a generic AI slogan. Resume remains dominant and keeps its existing saved-chat adapter.
- Work columns align consistently; metadata stays secondary. Mobile excerpt is intentionally clamped to three lines; Resume opens the complete original conversation.
- Goal and next learning action share one group. Section gaps decrease from 20px to 16px in the desktop rail; mobile learning sections use the same grouping. Progress remains separate and only uses existing verified/matching-user data.
- Recent work and mobile section spacing are tighter without reducing readable text or touch targets. Kazakh headings may wrap; they are not shrunk to fit.
- Header stays 64px plus existing top safe inset; four-tab bottom navigation, bottom safe-area expressions and Tutor offsets are unchanged. The Header current-page label is hidden only in mock review below 1200px to make room for persistent demo disclosure; destinations, labels and permissions are unchanged.

## Exact file changes

Modified from pre-polish source:
1. src/design/v11/dashboard/DashboardV11.tsx — presentation hierarchy/grouping, explicit mock-only subtitle and review context flag.
2. src/design/v11/dashboard/dashboard.css — scoped spacing, excerpt typography, mobile density and rail grouping.
3. src/design/v11/dashboard/dashboardCopy.ts — localized previous-attempt/next-step/empty-goal action copy.
4. src/design/v11/shell/HeaderV11.tsx — persistent localized demo notice only; existing action handlers unchanged.
5. src/design/v11/shell/shell.css — scoped responsive notice styling; no height/offset changes.
6. src/design/v11/shell/qaFixtures.ts — localized synthetic values and explicit debug guard; endpoint contracts/auth simulation unchanged.
7. src/index.css — only new Tailwind scan exclusions for the polish test and these notes.

Added:
1. src/design/v11/shell/reviewMode.ts — pure DEV/local/fixture/debug gates and document-scoped disclosure.
2. src/design/v11/shell/fixtureCopy.ts — RU/KK/EN demo text only.
3. tests/dashboard-v11-polish.test.ts — debug gate, localized fixtures and honest mock-disclosure/grouping checks.
4. docs/design/v11-dashboard-polish.md — this review/rollback record.

App.tsx, applicationChrome.ts, dashboardData.ts, ProgressDetailsV11.tsx, ThemeProviderV11, BottomNavV11, MoreMenuV11, all legacy module files, auth, backend, database, model artifacts, package.json and lockfile are preserved. The pre-polish source hash manifest is build/dashboard-v11-polish/before-hashes.json; scoped originals are under build/dashboard-v11-polish/before with .snapshot suffixes. No branch/commit/stash/push/merge/deploy operations occurred.

## Validation and evidence

Portable Node v24.18.0 and npm 11.16.0 only. Typecheck, production build, dedicated P0/P1/Dashboard/polish tests and the safe root test suite run with the existing non-local network guard. The exact-title baseline exception remains unchanged; database/cloud suites are not selected. Final counts and logs are in ignored build/dashboard-v11-polish.

Browser matrix: 375, 768, 1024, 1440px × RU/KK/EN × light/dark (24 cases), including localized fixture attempts and long Kazakh titles. Checked horizontal overflow, clipped labels, readable text, all visible Dashboard button targets >=44px, explicit demo disclosure, QA absence, Header height and bottom navigation. Normal review has 0 QA overlays; debug=1 has 1. Existing /admin transition plus theme switch preserves demo notice after the edge-case fix.

Actual JPEGs/JSON and four preserved before images: C:/Users/danii/.codex/visualizations/2026/12/05/01a244e8-4b92-7781-b66a-811418840535/dashboard-v11-polish-review. Before images are the saved approved Dashboard milestone; after images use the requested natural localized demo text. These are actual browser captures, not image-generated mockups.

Loading, empty, error and account ownership/quest-completion behaviors remain covered by Dashboard regression tests; browser state checks supplement them. Legacy / is checked against the saved P1 DOM/font baseline at 375/1440. Production isolation and unchanged default CSS are verified separately.

## Limitations

Chromium viewport emulation is not physical-device testing. This desktop browser reports zero safe-area inset: CSS inset preservation is verified, but a nonzero iOS notch/home-indicator and virtual keyboard need physical/device-browser checks. Live OAuth/RLS, real provider reasoning and production data were not exercised. Existing shared legacy dialogs and other module designs are outside this task. Fixture locale text does not translate real user-generated content when the UI language changes. Clamped attempt preview is not the entire problem statement; the existing Resume action exposes the full saved conversation.

## Rollback

Immediate visual rollback: open /. V11 stays DEV opt-in and is not a production build entry.

For source rollback of polish only, restore the seven listed modified files from build/dashboard-v11-polish/before/<original-path>.snapshot, then remove only the four new polish files after confirming no later work depends on them. Do not execute git reset/restore against HEAD: P0, P1 and full Dashboard already contain intentionally uncommitted work. Do not overwrite old P1, previous prototypes or stash. No rollback was executed.

## Final verification record

Typecheck PASS; production build PASS. Dedicated P0/P1/Dashboard/polish 38/38. Safe suite 503 total: 502 passed, 1 unchanged accepted title assertion, 0 skipped. Existing main chunk warning remains (517.57 kB; unchanged production chunk name). Production contains no preview/debug runtime; legacy CSS SHA-256 remains C7AAC038719A49185928A8C829545E3C9193AAAC7F13A89C6E0CE10CAA764346. No non-local network guard log was generated.

Final browser matrix 24/24: no horizontal overflow, clipped labels, small Dashboard targets or QA overlays in normal review; demo disclosure visible in all. RU mobile current card ~347.8px; long KK title wraps (~374.8px) without smaller text. Header 64px; zero-inset bottom padding 6px; existing mobile Tutor main/composer offsets remain above the 77.6px bottom bar. More Escape restores focus, with exactly four tabs. Guest/new/loading/error states retained. Resume opens the saved conversation; /admin query removal plus theme change retains disclosure.

Legacy / DOM and fonts match saved baseline at 375/1440 with zero V11 markers. App/data adapters/auth/Tutor/backend/manifests are byte-identical to pre-polish hashes. Seven existing files modified, four added; old P1 diff/stash preserved. All work remains uncommitted.
