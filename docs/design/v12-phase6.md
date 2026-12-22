# Engineerus Quest V12 — Phase 6: Projects, Recruitment and EngiMatch

Status: ready for owner review. Phase 7 has not started.
Audit first: [v12-collab-inventory.md](v12-collab-inventory.md), which records the existing features, data model, permissions and API before any UI work.

## Approach (no functional change)

- Four state owners keep their state and handlers: `ProjectsTab`, `ProjectRecruitmentPanel`, `ProjectRequestsPanel` and `EngiMatchTab`. Each gets an optional `renderV12` render prop that receives a typed controller **after all hooks** (`src/components/collabController.ts`).
- Every controller action is the component's own handler, with the same arguments, request bodies and notices as the legacy buttons.
- The four legacy render blocks are byte-identical; a test checks their SHA-256 hashes against Phase 5.
- `ProjectsTab` passes the V12 renderers on to its embedded recruitment and requests panels, so all three keep owning their state.
- `App` passes the render props only when the DEV-only chrome slots exist (`Projects`, `ProjectRecruitment`, `ProjectRequests`, `EngiMatch`). Production renders the legacy UI.
- On the DEV pages the profile stats strip is not shown on these tabs, as for the other V12 pages.
- No server, API, auth, Supabase, type or AI-prompt changes.

## EngiMatch — both entry points kept (owner requirement)

- **Standalone destination** (`engimatch`): sidebar, More sheet, Ctrl/⌘K, rendered by `EngiMatchTab`, redesigned here.
- **AI Tutor module:** the fifth module of the unchanged switcher (Tutor AI · MaterialSwap · PatentCraft · EngiLegal · EngiMatch). Its "Открыть раздел EngiMatch" link opens the standalone page (verified).
- Nothing is merged: the V12 EngiMatch page imports nothing from the Tutor (a test checks this).
- I tried a direct "EngiMatch in AI Tutor" button and **removed** it. Opening the Tutor restores the last conversation's module (existing `AIAssistantTab` behaviour, Phase 4A limitation 1), so the button landed on TUTOR AI instead of EngiMatch. The page keeps a plain note that the Tutor has an EngiMatch module.

## Projects (V12)

- **Header:** the existing title and subtitle, and **Create project**.
- **Tabs:** Mine (count) | Discover | Requests, using the V12 Tabs with arrow keys.
- **Cards:** discipline, status badge (the existing 6 statuses, each with its own tone), title, brief (three lines), owner ("Вы" for my projects), date and **Open project**.
- **Create / Edit form:**
  - title is required, ≤120 characters, with a counter;
  - description ≤5000 with a counter;
  - discipline; status (all 6, as legacy); visibility (3);
  - Save is disabled until the title is filled, as legacy.
- **Detail view:**
  - back link, discipline, title, coordinator, created date, access (owner only), status, and a "Ваш проект" badge;
  - owner-only **Edit** and **Archive**. Archive is disabled when the project is already archived. There is no confirmation and no hard delete, as legacy; an archived note explains the status can be changed with Edit.
- **Discover:** search, discipline, and status limited to open / in progress / completed (the values the API filter accepts), plus **Show more** (cursor).
- **States:** skeleton loading; empty (Mine offers Create); the existing error and success notices; guest sign-in.

## Recruitment and requests (V12)

- **Role cards:**
  - title, discipline, status (open / filled / closed);
  - description and a positions bar ("1 из 2 мест занято");
  - required and optional skill chips.
- **Owner:**
  - **Add role**, only for draft, open or in-progress projects (legacy rule);
  - **Edit** and **Close recruitment** (disabled when closed);
  - **Invite**, only on open roles: an available profile plus a note;
  - per application: **Accept / Reject** (pending) and **Message** (accepted);
  - sent invitations: **Cancel** (pending) and **Message** (accepted).
- **Role editor:** title (≤120), description (≤2000), discipline, positions (1–20), status (open / closed; "filled" is shown disabled, as legacy). Each skill has a checkbox, requirement and weight (1–100), with accessible names.
- **Member:**
  - **Apply** with a note, only when both the role and the project are open;
  - otherwise their own application status, plus **Message coordinator** when accepted;
  - otherwise the role status.
- **Requests tab:**
  - *My applications*: **Withdraw** (pending), **Message coordinator** (accepted);
  - *My invitations*: **Accept** (pending and not expired; expiry uses the legacy client rule), **Reject**, **Message** (accepted), and the expiry date.
- **Notices:** the legacy recruitment notices are English literals. V12 shows them localised (RU/KK/EN map), and unknown notices pass through unchanged. The legacy production UI still shows English, unchanged.

## EngiMatch (V12)

- **Modes:** Find teammate | Find project (segmented control).
- **Teammate steps:**
  1. **Project**, only my *open* projects, as legacy;
  2. **Open role**, only open roles with free positions, as legacy; disabled until a project is chosen;
  3. **Find**.
  
  Hints explain empty choices.
- **Result cards:**
  - name or project, discipline and university or role;
  - a **real score bar** (`score / 100`), reasons;
  - matched required and optional skills, discipline match;
  - missing required skills (highlighted);
  - shared tools, interests and languages.
  
  All of these are fields the existing API already returns.
- **Actions:** **Invite to team** / **Apply** through the original handlers (note "EngiMatch verified match", double-submit guard, list refresh). Done states show "Приглашение отправлено" / "Заявка отправлена".
- **States:** skeleton loading; empty ("before search", no teammates, no roles); error with **Retry** (re-runs the same search); guest sign-in. The method note and `engi-match-v1` are shown.

## Verification (local synthetic fixtures only)

- **Fixture `?collab=demo|empty|fail|slow`** (localhost DEV only, in memory):
  - 8 projects across all statuses, 9 roles, applications and invitations in every status (including expired), 3 candidates, and EngiMatch teammate and project matches;
  - a role whose application fails (500);
  - failing lists, 15-second slow lists, and an empty account.
- **Browser checks:**
  - **Owner:** create (trimmed title, notice, opens the project, Mine count 3 → 4); edit (prefilled, saved); archive (badge, button disabled, Add role hidden); accept an application (role becomes "Команда собрана"); add a role with skills (required/optional, weight); invite (sent list +1); cancel an invitation; close recruitment (invite form hidden); edit-role prefill; **Message** opens Messages.
  - **Member:** discover 4 → 5 with Show more; search "мост"; filter Open; no owner actions; apply (status shown); the failing apply shows the error and keeps the form.
  - **Requests:** withdraw; accept an invitation (then Message); an expired invitation has only Reject; Message coordinator opens Messages.
  - **EngiMatch:** only open projects and open roles listed; scores 86 / 72 / 41 with evidence; invite (done state); project mode loads automatically; a failing apply shows the error with Retry; a successful apply.
  - **Tutor module:** EngiMatch is fifth in the Tutor, and its link opens the standalone page; the sidebar entry is kept.
- **Tests:**
  - `tests/v12-collab.test.ts`: **14/14**. They cover byte-identical legacy blocks, handler mapping, both EngiMatch entry points and the module order, DEV-only slots, owner/member permissions, request rules, localised notices, and EngiMatch evidence. Two **interactive** tests mount the real `ProjectsTab` and `EngiMatchTab`: the V12 create sends the legacy request body, and the V12 invite sends the legacy note and refreshes.
  - The 8 existing collaboration UI tests pass unchanged (40/40).
  - Full safe suite under the network guard: **618 tests, 617 pass, 1 fail**. The failure is the pre-existing title test.
- **Build:** TypeScript passes. Production CSS is unchanged (`c7aac038…`), and no V12 identifiers are in `dist`. The chunks grow only from the inert controller branches: Projects 37.28 → 39.37 kB, EngiMatch 10.78 → 11.15 kB, main 517.62 → 517.67 kB.
- **Touch and text audit** (coarse pointer; projects, owner detail, role editor, member detail, requests and EngiMatch at 320, 375 and 768 px): **0** controls under 44 px, minimum text **12 px**, no horizontal overflow.
- **Contrast** (computed colours): every text pair ≥ 5.22:1 in light and ≥ 7.02:1 in dark.
- **Screenshots:** `build/v12-validation/collab6/` (30 images):
  - **1440:** projects, discover, owner detail, member detail, create form, role editor, requests in both themes, EngiMatch teammates, EngiMatch projects, EngiMatch error, English EngiMatch, loading, error, empty, guest;
  - **768:** projects, owner detail, EngiMatch;
  - **375:** projects in both themes, owner detail, member detail, requests, EngiMatch in both modes, Kazakh;
  - **320:** projects, owner detail, EngiMatch.

## Limitations

1. There is no direct link from standalone EngiMatch into the Tutor's EngiMatch module, because of the existing Tutor module-restore behaviour described above. Users switch modules in the Tutor as before.
2. Projects have no hard delete or archive confirmation, and recruitment has no undo. These match the existing implementation; nothing was added.
3. Legacy production keeps its English-only recruitment notices; only V12 localises them.
4. Initial-load errors in Projects have no Retry button. That is legacy behaviour; the user repeats the action. EngiMatch errors offer Retry, which re-runs the same search.
5. Fixture data follows the URL `lang` parameter, while the UI follows the stored preference.
6. On narrow phones the three project tabs scroll horizontally (V12 Tabs behaviour).
