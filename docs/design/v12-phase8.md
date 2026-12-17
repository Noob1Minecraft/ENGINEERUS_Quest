# Engineerus Quest V12 — Phase 8: Profile, Statistics and Leaderboard

The feature inventory, written before implementation, is in `v12-profile-inventory.md`.

## Implementation

- **`ProfileTab`:**
  - gets an optional `renderV12(controller)`;
  - its handlers (`saveProfile`, `saveSettings`, `runSearch`, `openPublicProfile`, `handleSignOut`) were **moved unchanged** above the early returns, so V12 can render the guest, loading and error states too;
  - both legacy JSX blocks are byte-identical (hashes `cdce9a03…` for guest/loading/error and `6356e727…` for owner/discover, test-enforced);
  - the existing source-level profile tests still pass.
- **`LeaderboardTab`:**
  - gets `renderV12` with the same rows; `LEADERBOARD_USERS` is now typed (`LeaderboardEntry`);
  - its JSX block is byte-identical (`1956d028…`).
- **`ProfileStats`:** unchanged (file hash `926fd87f…`).
- **`src/components/profileController.ts`:** `ProfileController` (state, validation results, handlers, legacy copy) and `LeaderboardController` (demo rows and the user's counters).
- **`src/design/v12/profile/`:** `ProfileV12.tsx`, `LeaderboardV12.tsx`, `profileCopy.ts` (RU/KK/EN) and `profile.css` (tokens only).
- **Profile page:** tabs for Профиль · Статистика · Найти инженеров. The legacy owner/discover mode is kept; Statistics is a V12 section of the owner mode.
  - **Profile:**
    - identity card (avatar URL or initial, name, @username, a "Уровень · XP" summary with a link to Statistics);
    - about, details, engineering focus chips, learning note, portfolio link;
    - **edit form** with the same fields, limits, validation, dirty state, and Save/Cancel rules as legacy, plus a sticky action bar;
    - profile next steps (the real completion steps, with a progress bar);
    - private settings (language select and two switches that save immediately);
    - account card with sign-out.
  - **Statistics** (authenticated server data only):
    - `GamificationState` level progress (`xp_into_level` / `xp_needed_for_next_level`) and total XP;
    - streak: current, longest, last active date;
    - achievements: earned first, with date and XP reward; locked ones stay "Ещё не получено";
    - skill XP;
    - activity counters from `account.progress` (Tutor, MaterialSwap and PatentCraft requests, quests completed, modules used).
    
    Daily and weekly quests and quest chains stay on the Dashboard, with a link there, to avoid duplication. The legacy client-side badges (ProfileStats) are not re-presented.
  - **Find engineers:** the same filters, search (limit 12), "load more" (cursor), public profile cards, open-profile (404 shows the privacy message) and close.
- **Leaderboard:**
  - a "Демо" badge and a warning banner with the legacy disclosure;
  - the table is titled "Пример рейтинга", its caption says "demonstration data, not real participants", and every row is tagged "Пример";
  - no "Чемпион" claim;
  - a separate "Ваш аккаунт" card shows the real XP, level and streak with the rank "Место не рассчитано";
  - guests get a sign-in prompt instead of zeros;
  - a note that filters and periods are not supported;
  - the legacy ProfileStats strip is not shown on the V12 leaderboard.
- **Integration:**
  - chrome slots `Profile` and `Leaderboard`;
  - App passes `gamification` and `gamificationStatus` (already loaded by App) to the V12 Profile only when the DEV slot exists;
  - `v12-page-main` layout;
  - the mobile tabs remain Home · Quests · Tutor · More (Profile and Leaderboard are reached through More).
- **Fixture** (`?profile=demo|empty|fail|slow|statsfail`, localhost DEV only):
  - synthetic in-memory account;
  - PATCH requests really change the state;
  - username `taken` → 409; "Скрытый профиль" → 404.

## Verification

- **Typecheck:** PASS.
- **Production build:** PASS.
  - CSS hash `c7aac038719a4918` is **unchanged**.
  - No V12 identifiers in `dist`.
  - Main chunk 517.71 kB (+0.04 kB for the App wiring); ProfileTab 34.00 kB; LeaderboardTab 3.72 kB.
- **Tests:**
  - new `tests/v12-profile.test.ts`: 13/13;
  - existing profile-ui, profile-v2, leaderboard-transparency, design-refinement, ui-consistency, i5-management-ui, direct-chat-ui and gamification tests: 50/50;
  - full safe suite: **642 tests, 641 pass, 1 pre-existing failure** ("browser title uses the Engineerus Quest product name").
- **Browser interactions (synthetic fixture):**
  - edit → save (PATCH, then refetch, "Профиль сохранён.");
  - taken username → error with the form kept open;
  - invalid username → inline error and Save disabled;
  - settings switch → PATCH and "Настройки сохранены.";
  - Statistics tab;
  - search → load more → hidden profile 404 message → open and close a public profile;
  - leaderboard signed in and as a guest.
- **Screenshots:** `build/v12-validation/profile8/` (40), covering:
  - 1440 px light/dark: profile, edit, stats, discover, leaderboard;
  - EN profile, KK stats, KK leaderboard;
  - empty-account stats, stats error, loading, error, guest profile, guest leaderboard;
  - 768 px;
  - 375 and 320 px light/dark: profile, edit, stats, discover, leaderboard, guest, loading, error, KK.
- **Touch / text / overflow:** 28 pages (profile, edit, stats, discover, leaderboard and both guest views × 320/375/768/1440).
  - 0 targets under 44 px;
  - minimum text 12 px;
  - no horizontal overflow.
  - A 320 px overflow, caused by the page header's grid track, was found and fixed.
- **Contrast:** light ≥ 4.63 (the shared reward badge), dark ≥ 5.16.
- **Keyboard:**
  - tabs use arrow keys with a visible focus ring;
  - Tab reaches Edit; Enter opens the form (`aria-expanded`) and the same button becomes Cancel;
  - native selects, switches and checkboxes; the sticky Save/Cancel bar.

## Known limitations (existing behaviour, not changed)

- **The leaderboard is demonstration data only.** Six hard-coded rows; no real ranking, filters, periods or pagination. The server's `GET /api/leaderboard` (`demo: true`) is still not called.
- **Statistics show no retry when `/api/gamification` fails.** App loads it once per sign-in and has no retry path; the message asks the user to refresh.
- **Legacy ProfileStats is approximate.** Its `xp % 100` "next level" bar, "/ 5" quest count and client-side badges differ from the server progression and achievements. It is no longer shown on any V12 page (only on the legacy Admin tab).
- **Avatar is URL only (no upload).** The client accepts `http://` URLs while the API accepts only HTTPS, so an http avatar fails at save with the generic "check the fields" error.
- **No account deletion, email or password change, or notification settings.** None exist in the app.
- **Focus after saving.** When the edit form closes after a successful save, focus returns to the document (as in legacy), not to the Edit button.
- **The "Настройки сохранены." / "Профиль сохранён." notice persists** across the profile tabs until the next action (legacy notice state).
- **On 320 px the third profile tab ("Найти инженеров")** is reached by scrolling the tab strip (or with the arrow keys).
