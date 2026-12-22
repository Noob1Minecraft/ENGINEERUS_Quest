# Engineerus Quest V12 — Phase 10: Admin Panel

The feature inventory, written before implementation, is in `v12-admin-inventory.md`.

## Implementation

- **`AdminTab`:**
  - gets an optional `renderV12(controller)` after every hook and handler;
  - the legacy view is byte-identical (`1a698405…`).
  - `revoke` is split into `revokeConfirmed` (the unchanged request part) and the legacy `revoke`, which still asks `window.confirm(t.confirmRevoke)` first.
- **`src/components/adminController.ts`:**
  - `AdminController` holds AdminTab's state and handlers; it exposes `revokeConfirmed` but not the native-confirm path;
  - `AdminGateState` (guest / loading / error / denied).
- **App:**
  - the access logic is unchanged (`GET /api/admin/access` sets `adminAccess`; the request counter; the nav shows Admin only when allowed);
  - with the DEV `AdminGate` slot, App renders `AdminGateV12` for every state **except** `auth.user && adminAccess === 'allowed'`; otherwise the legacy chain renders;
  - the only `<AdminTab>` element is still in the `adminAccess === 'allowed'` branch.
- **`src/design/v12/admin/`:** `AdminV12.tsx`, `adminCopy.ts` and `admin.css`.
  - **`AdminGateV12`:**
    - presents App's states with App's own texts: sign-in, checking, could-not-verify with Retry, access denied;
    - adds a "server checks access on every request" note;
    - it receives only a state and loads no data.
  - **`AdminV12`:**
    - page header with Feedback and Administrators tabs (with counts) and the legacy action error or notice;
    - **feedback inbox:** status badge, submitter, date and a two-line preview; `aria-current` on the selected row; up to 25 rows, stated truthfully;
    - **feedback detail:** submitter, status badge, rating, area and category (localized labels for the known codes, raw value otherwise), date and time, the full message, and the status select (new / reviewed / resolved, disabled while saving);
    - **administrators:** granted date; "Текущий аккаунт" with **no revoke on your own row**;
    - **user search:** 2–80 characters, the button disabled under 2; grant for non-admins, an "Администратор" badge for admins;
    - **revoke:** a **V12 destructive dialog** with the legacy question, the person's name and the server's last-admin rule; Cancel is the default focus and only Confirm calls `revokeConfirmed`;
    - loading, error with Retry, and empty states.
  - On one-column layouts, selecting a feedback row moves focus to its detail.
- **Fixture** (`?admin=demo|empty|fail|slow|accessfail|accessslow`, localhost DEV only):
  - synthetic feedback, administrators and users in the real shapes;
  - **non-admin roles get 403 `admin_forbidden` on every data endpoint**, as the server does;
  - revoking the last admin gets 409;
  - the access check can fail or be slow.

## Permission-preservation checks

| Check | Result |
|---|---|
| Server authorization | `server/routes/admin.ts`, Supabase migrations, `src/admin/adminApi.ts`, `src/auth`, `vercel.json`: **no changes** (`git diff` empty) |
| Admin data only after the server check | the single `<AdminTab>` is in the `auth.user && adminAccess === 'allowed'` branch (test-enforced); the gate component contains no fetch or access logic (test-enforced) |
| Non-admin denial | user fixture plus direct `/admin` navigation (popstate): "Нет доступа", **0 admin data requests**, no Admin nav item; a direct `fetch('/api/admin/admins')` returns 403 from the fixture, mirroring `requireAdmin` |
| Guest denial | guest fixture plus `/admin`: "Войдите в аккаунт" with Sign in; **0 `/api/admin` requests** |
| Revoke confirmation | V12: explicit dialog, Cancel by default; Cancel and Escape send nothing; Confirm sends `DELETE /api/admin/users/:id/admin`; `window.confirm` is never called (a jsdom stub throws if it is). Legacy: `window.confirm` unchanged |
| Self-revoke | no button on your own row (as legacy); the server keeps the last-admin 409, and on refusal the admin stays listed with the legacy action error |
| Grant | `POST … {}` (no role fields), unconfirmed as in legacy |
| Privacy | no email, phone, auth metadata or tokens rendered (test-enforced, as legacy) |

## Verification

- **Typecheck:** PASS.
- **Production build:** PASS.
  - CSS `index-*.css` hash `c7aac038719a4918` is **unchanged**.
  - No V12 identifiers in `dist`.
  - Main chunk 518.55 kB (+0.03 kB); AdminTab chunk 11.84 kB.
- **Tests:**
  - new `tests/v12-admin.test.ts`: 11/11;
  - existing `admin-ui` and `admin-api` tests (plus shell and dashboard): 34/34;
  - full safe suite: **666 tests, 665 pass, 1 pre-existing failure** ("browser title uses the Engineerus Quest product name").
  - The Phase 8 test pattern for the stats-strip condition was widened to allow the added admin condition; the behaviour is unchanged.
- **Browser flows (synthetic):**
  - admin access through the nav (the URL becomes `/admin`);
  - feedback status change ("Сохраняем…", then the badge updates);
  - row selection;
  - search (disabled under 2 characters), then grant (notice, list grows);
  - revoke: Cancel keeps the admin with focus returned; Confirm removes them with the notice; no native confirm;
  - non-admin denied, guest denied, and the 403 on direct requests;
  - legacy `p1-preview` still shows the legacy `.eq-admin`.
- **Screenshots:** `build/v12-validation/admin10/` (41).
  - 1440, 768, 375 and 320 px × light/dark: feedback, administrators with search results, access denied.
  - Additional states: revoke dialog (1440 light/dark, 375, 320), after grant, selected row (1440 dark, 375 dark), guest (1440, 375 dark), access checking, access error, data loading, data error, empty (1440, 375), KK feedback, EN administrators.
- **Touch / text / overflow:** 20 views (feedback, administrators, revoke dialog, denied, guest × 320/375/768/1440).
  - 0 targets under 44 px;
  - minimum text 12 px;
  - no overflow.
- **Contrast:** light ≥ 4.90, dark ≥ 5.16.
- **Keyboard:**
  - arrow keys switch tabs with a visible ring;
  - Tab reaches "Отозвать доступ"; Enter opens the dialog with focus on Cancel;
  - Escape closes it without a request and returns focus to the button.
- **Found and fixed:**
  - the detail meta squeezed at mid widths (now auto-fit);
  - the revoke title split a word on 320 px (now a smaller title size on the narrowest phones).

## Known limitations (existing behaviour, not changed)

- **Feedback:** the newest 25 only; the server cursor is not used by the UI; no filters, search, replies or deletion.
- **No other admin capabilities:** no platform statistics, user management beyond the admin role, content moderation, other roles, audit log or exports.
- **Granting admin has no confirmation** (legacy); revoking does.
- **Action errors are generic.** A 409 (last admin) or 404 shows "Действие не выполнено…", not the specific reason.
- **The access state is checked once per sign-in.** A role revoked meanwhile is enforced by the server (403) on the next request; the UI then shows the load error.
- **Area and category labels** are localized for the known codes; unknown codes are shown raw.

## Remaining issues for the final audit (all phases)

1. **Production cutover not done.** Every V12 page is DEV-only (chrome slots); production still renders the legacy UI, the legacy error fallback, and the CSS bundle with hash `c7aac038…`.
2. **Pre-existing failing test:** "browser title uses the Engineerus Quest product name".
3. **Main bundle size:** 518.55 kB (above Vite's 500 kB warning; pre-existing).
4. **Shared `Dialog` titles:** base `overflow-wrap: anywhere` can split long RU/KK words on 320 px. Fixed locally for the admin confirmation; a global rule (for example `hyphens: auto` or a smaller title size) should be decided in the audit.
5. **Header brand** is truncated at 320 px (shell, Phase 2).
6. **Product gaps found along the way (not V12 defects):**
   - leaderboard is demo-only;
   - legacy ProfileStats approximations;
   - Tutor deep-link module restore;
   - Messages has no "load older" and its unread badge lags;
   - no password recovery;
   - auth errors persist across modes;
   - admin feedback paging.
7. **Dead code:** `OnboardingModal`. `LibraryDeleteDialog` is used only by the legacy views.
8. **New files are committed with LF**; Git normalizes them on checkout (CRLF warnings only).
