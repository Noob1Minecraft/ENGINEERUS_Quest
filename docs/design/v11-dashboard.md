# Full Dashboard V11 — owner review

Date: 2026-12-14. Worktree C:/Users/danii/.codex/worktrees/linear-brilliant-v11-p0/dependency-remediation-clean; branch codex/linear-brilliant-v11-p0; HEAD 27a0c2a9d690566a12c11548e66b1cf6d8604449.

This phase replaces Dashboard presentation completely in the existing development-only p1-preview.html entry. It does not enable V11 at / or ship the preview in production. P0/P1 are foundations; this is the first full content migration. Remaining module pages and shared legacy dialogs have not been restyled yet. Their subsequent packages require owner approval.

## Approved reference and comparison

Reference inspected: linear-brilliant-concept-v1.1/screenshots/dashboard-desktop-light-viewport.jpg, refinement.css, concept code and P0 palette/font definitions under the existing visualization directory. All prototype files remain unchanged.

| Approved v1.1 element | Integration |
|---|---|
| Main content plus learning rail | Same structural hierarchy; 248px rail at >=1200px, responsive below |
| Compact current-work panel with prominent Resume | Latest existing saved chat, latest student attempt preview, working user-scoped Resume |
| Engineering beam diagram in illustrative prototype | Not copied as account data. API has no structured current-problem/diagram/stage contract. Existing student text supplies a meaningful preview; no invented beam/task/results |
| Step/stage progress | Not invented. Actual server quest-chain next step appears when available; otherwise honest missing/loading/error state |
| Recent work rows | Compact flat rows from other saved conversations; current conversation excluded |
| Quests | Two available existing quest definitions, completed definitions excluded; links use existing Quests workflow, no auto-completion |
| Learning goal and progress | Server quest chains, existing App user projection for completed quests and canonical/gamification XP/level, authoritative gamification percentage; detailed daily/weekly/skill/achievement/chain data in disclosure |
| Tool chips | Existing MaterialSwap/PatentCraft/EngiLegal modes plus real Tutor entry. No unsupported direct mode launcher: existing Tutor restores its saved conversation/module |
| Technology-blue, neutral type, light/navy-graphite | Existing semantic tokens and local Noto Sans reused throughout Dashboard; no legacy white panels in dark Dashboard |
| Guest state | Distinct branded onboarding, no user progress statistics or fabricated current work |

Spacing follows the 4px system: 20px current-card padding, 24px section spacing, 28px desktop content/rail gap, compact recent rows, 13px captions/14px body. Current-work title 22px desktop/20px mobile; page title 26px/24px. Blue actions, 7/10px radii, >=44px button targets and scoped focus indicators. No oversized hero, robot feature, decorative engineering drawing, new UI library or unrelated style exploration.

## Existing data and behavior

App retains its providers, authentication, account/progress queries, quest handlers, beta mutations, routing state and lazy modules. A new optional Dashboard presentation slot receives existing data/callbacks only. The complete legacy Dashboard JSX remains as the alternate branch, protected by a source hash regression test.

Dashboard adds only authenticated read requests to existing contracts:
- GET /api/chats?limit=20: most recently updated existing conversations.
- GET /api/chats/:id/messages?limit=50: current preview; only the latest student/user message is shown, never the AI solution.

These are recent windows, not a complete cross-product audit log. No documents/projects activity feed is fabricated. Request cleanup aborts stale reads and suppresses results after account changes. Cached canonical account data must match the current auth user ID. Gamification is displayed only with a matching account and ready state, so an error cannot recycle another account's old progress. Guests make no history request.

Resume writes the existing Engineerus AI active-chat sessionStorage key (actual code: engineerus:ai:active-chat:<userId>) and calls the existing navigation handler with saved module. Storage failure shows an error without silently opening the wrong conversation. No Tutor source, hint progression, grading, model behavior, auth or API contract changed.

All onboarding destinations (profile, Tutor, quests, projects) and completion/retry callbacks remain available with new styling. Detailed progress data remains accessible via progressive disclosure. Footer structure/content and notices remain unchanged; P1 theme styling is retained.

## Honest states

- Guest: signup/sign-in entry, existing Tutor access, genuine catalog quests, no account numbers.
- Authenticated with no saved history: clear start state, actual account progress when loaded; no current problem/stage invented.
- Returning: real saved conversation and student text; other real conversations in recent list.
- Loading: named status/skeleton regions; no fabricated placeholders for scores/tasks.
- Error: independent history and account/progress failure messages; history Retry performs a fresh read. Existing App account/gamification loading behavior and refresh recovery remain unchanged.
- No available quests: explicit empty section; no fake replacement tasks.
- Missing preview: truthful message about recent messages; actual conversation can still be resumed.
- Language: RU/KK/EN labels and existing account/local language handling; user-generated titles/messages retain their original language.

## Files

Modified from the preserved P1 state:
- src/App.tsx — optional Dashboard slot and home-only layout class; legacy Dashboard unchanged.
- src/components/applicationChrome.ts — Dashboard data/presentation contract using existing types.
- src/design/v11/shell/ApplicationChromeV11.tsx — stable Dashboard component in the DEV chrome bridge.
- src/design/v11/shell/preview.tsx — Dashboard-only stylesheet import.
- src/design/v11/shell/qaFixtures.ts — explicit localhost-only returning/new/loading/error QA cases, clearly marked synthetic. Uses existing catalog definitions; no real account writes.
- src/index.css — only Tailwind scan exclusions for new test/document files.

Added:
- src/design/v11/dashboard/DashboardV11.tsx
- src/design/v11/dashboard/ProgressDetailsV11.tsx
- src/design/v11/dashboard/dashboardData.ts
- src/design/v11/dashboard/dashboardCopy.ts
- src/design/v11/dashboard/dashboard.css
- tests/dashboard-v11.test.ts
- docs/design/v11-dashboard.md

No dependency/lockfile changes. No production/backend/Supabase/Tutor/Roadmap sources changed. No branch operations, commits, pushes, merges or deployment.

## Preview and QA

Use the existing portable Node 24.18.0/npm 11.16.0. Local Vite port 5204 uses process-only synthetic Supabase configuration from P1 QA instructions; no .env changes. Examples:
- /p1-preview.html?fixture=user&lang=ru&dashboardState=returning
- /p1-preview.html?fixture=user&lang=en&dashboardState=new
- /p1-preview.html?fixture=guest&lang=kk
- /p1-preview.html?fixture=user&dashboardState=loading (15-second asynchronous fixture delay)
- /p1-preview.html?fixture=user&dashboardState=error (expected synthetic HTTP 503 responses)

State fixtures are confined to explicitly requested localhost DEV mode, with a visible QA badge and blocked non-local requests. They are not production data or a simulated AI backend. Normal preview reads existing application responses. Browser verification uses mocks only; no production provider/database calls.

Validation commands: portable npm run typecheck; portable npm run build; safe npm --ignore-scripts test with the existing ignored network guard; dedicated node node_modules/tsx/dist/cli.mjs --test tests/dashboard-v11.test.ts tests/v11-shell.test.ts tests/design-foundation-v11.test.ts. Existing exact-title baseline failure is retained; index.html and that assertion are unchanged. Cloud/database suites are not selected.

Evidence/logs: build/dashboard-v11-validation (ignored); visualization directory dashboard-v11-review (actual JPEG screenshots and JSON). The full pre-phase source was preserved in build/dashboard-v11-validation/before; copied TypeScript/JavaScript files have .snapshot suffixes to avoid compiling the backup as source. Standalone tests do not depend on that local backup.

## Subsequent implementation packages — NOT IMPLEMENTED

Each package must migrate the full page, states, forms and popups to V11 surfaces, typography and both themes, instead of wrapping legacy white cards in dark chrome. Preserve existing controller/data functions; extract presentation boundaries only where necessary. Keep each migration opt-in until verified. Do not implement these together or without owner review.

| Package | Likely existing files / proposed boundary | Preserved behavior | Acceptance / regression |
|---|---|---|---|
| Quests | QuestsTab.tsx; new V11 quest presentation | All quest-specific gates, completion callbacks and XP rules | RU/KK/EN, completed/locked/empty/error; no auto-completion; existing quest tests |
| Learning & Books | RoadmapBooksTab.tsx; new V11 learning view after separate approval | Route/steps, discipline/language filters, verified external links and book content | Filter/link parity, keyboard, both themes, responsive lists; content diff |
| Documents & Images | DocumentsTab.tsx, AiAttachmentPicker.tsx; V11 library states | Owner-only reads, uploads, processing/ready/failed/OCR states, Tutor attachment handoff | Mock uploads/errors, size/type restrictions, private-resource controls, all states dark/light |
| Profile + shared form/dialog presentation | ProfileTab.tsx, UI presentation for existing profile/auth/feedback dialogs | Account/public profile permissions, saved settings, language/auth handlers; no auth behavior change | Unsaved forms/theme changes, guest/owner views, long labels, validation/focus/contrast |
| Projects | ProjectsTab.tsx; V11 project list/detail/forms | Draft privacy, roles, applications/invitations and status transitions | Owner/member/public states; mocked request payload parity; no real mutations |
| EngiMatch | EngiMatchTab.tsx; V11 results/filter view | Existing scoring, eligibility and project-role contracts | Empty/error/results, eligibility, no fake recommendations |
| Messages | DirectChatTab.tsx; V11 inbox/transcript/composer | Conversation eligibility, message IDs, read states, drafts and permissions | Mock two-user conversation, keyboard/mobile composer, draft/theme persistence, no real send |
| Leaderboard | LeaderboardTab.tsx; V11 list presentation | Existing demonstration-data labeling; do not imply a live ranking backend | Localized demo disclosure, accessible rows, mobile density, no invented account rank |
| AI Tutor (highest risk, separate approval) | AIAssistantTab.tsx, AiAttachmentPicker.tsx, presentation-only chat regions | Progressive hints, disclosure protections, existing modes/history/drafts/attachments, saved notes, composer/transcript scrolling | Mock provider only; attempt/hint/revision flows, history, attachments, mode restoration, mobile keyboard/device tests and theme state persistence |

Every package: reuse P0 semantic tokens and local typography; scope styles to its migrated view, remove legacy content styling only inside that view, maintain desktop/sidebar and four mobile tabs. Run typecheck/build/safe tests plus focused module tests and 375/768/1024/1440 × RU/KK/EN × themes. Check accessibility, keyboard and actual user states. Roll back via its optional presentation slot; never reset unfinished work or edit backend contracts. Full app coherence is the eventual goal, not a claim that this Dashboard phase already migrates every module.

Engineering Workspace is a separate functionality/product decision. Existing Tutor workspace CSS does not establish a production Engineering Workspace backend; this phase adds no such destination or workflow.

## Limitations and rollback

Static reference differs in data-dependent content: no invented engineering diagram, stage, recent documents or user stats. Real user titles/messages are plaintext excerpts; there is no automatic diagram extraction. Resume uses the existing first-page chat mechanism. Tools open the existing Tutor workflow rather than overriding its restored conversation mode. Detailed progress disclosure may be long for active accounts; it is intentionally secondary to learning actions.

Desktop Chromium emulation is not a physical mobile keyboard/device or WCAG certification. Live OAuth, RLS, provider reasoning and real uploads are not tested here. Other pages and legacy shared dialogs remain pending subsequent packages. No rollout is authorized.

Immediate rollback: open /. The opt-in preview is excluded from production; persisted theme does not activate it. Source rollback, if later requested, should use the exact pre-phase snapshot/hash inventory for only these changes; do not reset to HEAD or overwrite existing P0/P1 work. Previous prototypes/screenshots, old P1 worktree and stash are preserved.

## Final recorded verification

Portable Node v24.18.0/npm 11.16.0: typecheck PASS; build PASS (existing >500 kB main warning, same 517.57 kB as P1). Dedicated P0/P1/Dashboard: 35/35 passed; Dashboard-specific 14/14. Safe suite: 500 total, 499 passed, 1 accepted exact-title baseline failure, 0 skipped. No cloud/database suites or external providers used.

Production entry excludes Dashboard/V11 preview; default CSS SHA-256 remains C7AAC038719A49185928A8C829545E3C9193AAAC7F13A89C6E0CE10CAA764346. Only the six listed existing files changed in this phase; seven files added. Other module/auth/backend/manifests remain byte-identical to the preserved P1 snapshot. Old P1 diff blob and stash match the previously recorded values.

Browser: 24 layout/locale/theme cases, no horizontal overflow, clipped buttons or legacy hero/image inside Dashboard. Correct dark canvas/surface/accent/font values confirmed. Guest, authenticated returning/new, loading, error and no-quest states exercised. Resume selects the expected saved chat/module; keyboard disclosure and legacy / DOM+font parity at 375/1440 confirmed. Final mobile caption specificity polish was checked by browser; it changes only excluded preview CSS.

Completion regression note: the Dashboard receives the existing App UserProfile projection. Completed quest IDs use that matching-user projection (which includes /api/quests fallback and /api/quests/complete updates) rather than waiting for stale canonical account data to refresh. XP/level fallback similarly respects the matching-user projection; authoritative ready gamification remains preferred. No progress calculation or mutation handler changed.
