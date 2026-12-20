# Engineerus Quest V12 — Phase 8 inventory: Profile, Statistics, Leaderboard (before redesign)

This was a read-only audit, written before any Phase 8 UI work. It records only what exists.

## Data sources (authenticated)

| Source | Endpoint | Owner | Used for |
|---|---|---|---|
| `CanonicalUser` | `GET /api/me` | App (`account`) | profile, private settings, `progress` (`total_xp`, `level`, `streak_days`, `longest_streak`, `requests_count`, `material_count`, `patent_count`, `modules_used`), `completed_quests` |
| `GamificationState` | `GET /api/gamification` | App (`gamification`, status idle/loading/ready/error) | progression (level, `xp_into_level`, `xp_needed_for_next_level`, `progress_percent`), streak (current, longest, last active, Asia/Almaty), daily/weekly quests, achievements (`earned_at` or null), skill XP, quest chains |
| `UserProfile` (`user`) | derived from `/api/me` in App | App | XP, level, streak, username; **guest defaults** (0) when signed out |
| Taxonomies | `GET /api/profile-taxonomies` | `ProfileTab` | disciplines, skills, tools, interests |

## ProfileTab (`src/components/ProfileTab.tsx`): the real features

- **States:**
  - guest: title, subtitle and "Войти" (`onRequireAuth`);
  - loading: a spinner while `accountLoading || auth.loading`;
  - error: an alert when the account, profile or settings are missing ("Обновите страницу").
- **Mode switch:** "Мой профиль" or "Найти инженеров" (`aria-pressed` buttons).
- **Owner view:**
  - avatar (the URL, or an initial);
  - display name, `@username`;
  - chips for XP, Level and streak (current / longest);
  - bio (or an "add a bio" hint), university, discipline;
  - availability, profile and portfolio visibility;
  - skills, tools and interests (taxonomy labels);
  - a learning-context note; languages; a portfolio link (opens in a new tab).
- **Edit form** (toggled by "Редактировать" / "Отмена"; Cancel resets the form). These are the only editable fields:
  - `username`: required, 1–50 characters of letters, digits, `_` `.` `-`; maxLength 50;
  - `display_name`: max 100;
  - `avatar_url`: http(s), max 2048;
  - `university_name`: max 200;
  - `portfolio_url`: http(s), max 2048;
  - `primary_discipline_id`: select;
  - `bio`: max 2000, with a counter;
  - `profile_visibility` and `portfolio_visibility`: public / authenticated / private;
  - `available_for_projects`: checkbox;
  - skills, tools, interests: checkbox pickers from the taxonomies;
  - languages: ru / kk / en checkboxes.
  
  Inline errors appear for username and URLs. An "unsaved changes" status shows while dirty, and a `beforeunload` guard is active while editing. Save is disabled while saving, invalid or clean.
  
  Save sends `PATCH /api/me/profile`, then `GET /api/me`, calls `onAccountChange` (App updates `account` and `user`), closes the form and shows "Профиль сохранён." Errors are mapped: `username_taken`, `invalid_profile_input`, or generic.
- **Profile next steps:** five completion steps from `getProfileCompletionSteps` (name, discipline, bio, skills or interests, university). While any are incomplete, an "Редактировать" link is shown.
- **Private settings** (each change saves immediately):
  - preferred language (select);
  - allow project invitations and allow direct messages (checkboxes).
  
  Each sends `PATCH /api/me/profile-settings`, then `GET /api/me`, then shows "Настройки сохранены." The controls are disabled while saving. The panel also has an "auto-saved progress" note.
- **Sign out:** `performProfileSignOut(onSignOut)`, guarded against double clicks, showing "Выход…", with an error message on failure.
- **Find engineers:**
  - filters: query, discipline, skill, "available only";
  - search sends `GET /api/profiles?…&limit=12`, with cursor "Показать ещё";
  - result cards (`PublicProfileCard`) have "Открыть профиль", which loads `GET /api/profiles/:id`; a 404 shows the privacy message;
  - the selected public profile is shown with a close button;
  - loading, empty ("не найдены") and error states.
- **Not present:** no avatar upload (URL only), no email or password change, no account deletion, no notification settings, no theme setting (the header toggles the theme).

## ProfileStats (`src/components/ProfileStats.tsx`): context strip on other tabs

- **Where it appears:** above tabs that are not yet V12 (now leaderboard and admin). It is not shown on the Profile page.
- **XP / Level / Streak cards:** from `user` (real for signed-in users, 0 for guests).
- **Quests card:** "`completed_quests.length` / 5".
- **"Next level" bar:** computes `xp % 100`. This is **not** the server progression: the server's `xp_needed_for_next_level` varies (150 at level 3 in the fixture). The bar is therefore approximate.
- **Five client-side badges** (Novice, Explorer, Regular, Experienced, Universal):
  - unlocked by client rules on `user` counters (requests ≥ 1, materials ≥ 1, streak ≥ 3, XP ≥ 100, 5 modules), or by matching `user.achievements` strings;
  - these are **not** the server achievements from `/api/gamification`;
  - a badge dialog shows progress and "go to complete" (navigates to a tab or module).

## LeaderboardTab (`src/components/LeaderboardTab.tsx`)

- **The data is entirely demo:**
  - six hard-coded rows (`LEADERBOARD_USERS`: names, universities, XP, level, streak), with "Чемпион" on row 1;
  - the page shows `leaderboardDemoNotice` ("Демонстрационные данные… Реальный рейтинг пока не рассчитывается.");
  - the server also has a `GET /api/leaderboard` that returns `demo: true` (five rows), but the **frontend never calls it**.
- **The current user's row is real:** username, XP, level and streak come from `user`, and the rank is always "—" (`leaderboardUnranked`). The header has "Личная статистика" with "Место не рассчитано" and the user's XP and level.
- **No filtering, sorting, periods or pagination.** Signed-out users see guest defaults (0 XP) in "their" row.

## Permissions

- **Profile and settings:** owner-only via the JWT, server-side; the client only PATCHes `/api/me/...`.
- **Public profiles:** respect visibility (404 when hidden).
- **Search:** bounded (limit ≤ 25), with no totals.
- **Leaderboard:** public, demo.

## Phase 8 plan

- **Profile:** `ProfileTab` gets `renderV12` after all hooks. Its handlers are moved, unchanged, above the early returns so that V12 can render the guest, loading and error states too. The legacy JSX blocks are hash-tested.
- **Statistics:** V12 shows the **server** state (`GamificationState` and `account.progress`) on the Profile page:
  - level progress, streak, achievements (earned date or locked), skill XP;
  - activity counters (Tutor requests, MaterialSwap, PatentCraft, modules used).
  
  Quest chains and daily/weekly quests stay on the Dashboard. The legacy client-side badges are not re-presented, to avoid conflicting "achievement" systems.
- **Leaderboard:** `renderV12` with the same rows. V12 labels the table as demo throughout (banner, "Пример" caption, no "Champion" claim) and separates the real "Your account" statistics. Guests get a sign-in prompt instead of zeros. The ProfileStats strip is not shown on the V12 Leaderboard.
