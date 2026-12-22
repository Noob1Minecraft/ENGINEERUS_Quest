# Engineerus Quest V12 — Phase 10 inventory: Admin Panel (before redesign)

This was a read-only audit, written before any Phase 10 UI work. It records only what exists.

## Access and permission checks

- **Route:**
  - `/admin`: `activeTab` starts as `admin` when the path is `/admin`;
  - App keeps the URL in sync (pushState) and handles back/forward (popstate);
  - Vercel rewrites `/admin` to `/index.html`.
- **Client gate** (App, display only; it grants nothing):
  - `checkAdminAccess()` calls `GET /api/admin/access`, which returns `{ is_admin }` for the verified token, and sets `adminAccess` to idle / loading / allowed / denied / error;
  - a request counter ignores stale answers;
  - the check re-runs when the auth user changes.
  - **Signed out:** "Войдите в аккаунт" with Sign in.
  - **Checking:** "Проверяем доступ…".
  - **Error:** "Не удалось проверить доступ" with Retry.
  - **Not an admin:** "Нет доступа — нужна роль администратора".
  - `AdminTab` (and every admin request) mounts **only** when `adminAccess === 'allowed'`.
- **Navigation:** the Admin item appears only when `adminAccess === 'allowed'`, in the legacy sidebar and bottom nav and the V12 sidebar, More sheet and command menu.
- **Server enforcement** (`server/routes/admin.ts`):
  - every route except `/access` uses `authenticate`, the rate limiter and `requireAdmin` (`repository.isAdmin(token)`, otherwise 403 `admin_forbidden`);
  - mutations add a mutation rate limiter;
  - inputs are validated with zod (UUIDs, enums, strict bodies);
  - the Supabase RPCs are `security definer` and re-check `is_admin()`.
- **Database safeguards** (`admin_revoke_role`):
  - an advisory lock;
  - the caller must be an admin;
  - the target must exist (404);
  - **the last administrator cannot be removed** (409 `last_admin_required`).
  
  `admin_grant_role` sends no role fields from the client (`{}` body, strict).

## Capabilities (AdminTab)

| Capability | API | Notes |
|---|---|---|
| Beta feedback list | `GET /api/admin/feedback?limit=25` | the newest 25 only; the server cursor (`next_cursor`) is **not used** by the UI (no paging); no search or filter |
| Feedback detail | from the list row | rating, product area and category (raw codes), submitted date and time, full message |
| Feedback status | `PATCH /api/admin/feedback/:id/status` `{status}` | new / reviewed / resolved through a select; "Сохраняем…" while busy; no confirmation |
| Administrator list | `GET /api/admin/admins` | name, @username (or a short id); "Текущий аккаунт" on your own row (**no revoke button for yourself**) |
| User search | `GET /api/admin/users?query&limit=20` | at least 2 characters (the button is disabled below that), max 80; results show "Администраторы" or "Назначить администратором" |
| Grant admin | `POST /api/admin/users/:id/admin` `{}` | **no confirmation** (legacy); adds the user to the list and marks the result; "Доступ обновлён." |
| Revoke admin | `DELETE /api/admin/users/:id/admin` | **native `window.confirm("Отозвать административный доступ у этого пользователя?")`**; on success removes the user from the list and unmarks the result; a server 409 (last admin) shows the generic action error |

- **Not present:**
  - platform statistics;
  - general user management (ban, delete, edit);
  - moderation of content;
  - roles other than `admin`;
  - audit-log viewer;
  - feedback deletion or replies;
  - exports.
- **States:**
  - **Loading:** "Загружаем административные данные…".
  - **Error:** "Не удалось загрузить данные" with Retry (`load()`).
  - **Empty feedback:** "Новых отзывов пока нет".
  - **Search:** "Совпадений не найдено".
  - **Action results:** a generic action error, and an "Доступ обновлён." notice.
- **Privacy:** the projections contain no email, phone or auth metadata (test-enforced). The display name falls back to "Engineer" plus the first 8 characters of the id.

## Phase 10 plan

- **Access gate:** App keeps the same `adminAccess` logic. A DEV-only `AdminGate` slot only *presents* the guest, loading, error and denied states. `AdminTab` still mounts only when `auth.user && adminAccess === 'allowed'`.
- **`AdminTab`:** `renderV12` after all hooks and handlers; the legacy JSX is hash-tested.
- **Revoke:** split into `revokeConfirmed` (the unchanged request part). Legacy keeps `window.confirm`; V12 requires the same explicit confirmation in a V12 destructive dialog (Cancel focused by default). The server and database safeguards are unchanged.
- **Grant:** stays unconfirmed (as legacy). Status changes stay immediate. No paging, filters, stats or new powers.
