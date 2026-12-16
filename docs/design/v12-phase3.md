# Engineerus Quest V12 — Phase 3: Quests and Learning & books

Branch `claude/eq-redesign-v12` in `C:\Users\danii\.claude-worktrees\engineerus-redesign`. These pages render only through DEV-only App slots; production `/` still renders the legacy `QuestsTab` and `RoadmapBooksTab`.

## Preview

Start Vite as described in `v12-phase2.md`, then open:
- Quests, signed in, mid-progress: `http://127.0.0.1:5312/v12-app-preview.html?fixture=user&dashboardState=returning&progress=1&quests=progress`, then choose Quests.
- Other quest states (`quests=`):
  - `done`: all quests completed
  - `empty`: empty catalogue
  - `claimfail`: the server rejects claims
- Loading and error: `dashboardState=loading|error`. Guest: `fixture=guest`.
- Learning & books: same URL, then choose Learning & books (desktop sidebar, More, or Ctrl/⌘ K).

All fixture data is synthetic, localhost-only and marked "Demo"; non-local requests are blocked.

## How App connects the pages

`App.tsx` has two optional DEV-only slots, following the Dashboard pattern:
- **`Quests`** receives `user`, `account`, `quests`, `gamification`, the loading flags and the existing `handleCompleteQuest`, `handleNavigateToQuest` and sign-in handlers.
- **`Learning`** receives `lang` and `handleNavigateToQuest`.

When a slot renders, the legacy `ProfileStats` bar is hidden on that page, because the V12 page shows its own summary. Without a slot, the App tree is unchanged.

## Quests

- **Quest actions** match the legacy `QuestsTab` rules exactly; this is covered by a test:
  - First contact opens the Tutor; Material scout opens MaterialSwap; Module explorer opens the Tutor.
  - XP hunter can be claimed at 100 XP; Streak master at a 3-day streak.
  - Any other quest is claimed directly.
- **Statuses:**
  - Reward ready, In progress, Available, Sign-in required, Completed.
  - Completion comes only from the account's completed quests.
  - Progress bars appear only where a real account number exists: XP, streak, Tutor modes used.
- **Claiming** calls the existing `onCompleteQuest`:
  - The button shows a pending state while the request runs.
  - The result is announced politely to screen readers.
  - If the quest is still not completed afterwards, an inline error is shown and the quest stays claimable.
- **Server gamification** is shown only when it has loaded for the signed-in user: daily and weekly quests with progress, learning chains with next-step links, achievements (earned or locked) and skills.
- **States:** guest (sign-in card; no numbers or progress), loading skeletons, account error (no summary built from failed data), empty catalogue, and empty filter results.

## Learning & books

- **Learning path:**
  - The five existing stages, shown as numbered cards with topics split from the existing descriptions.
  - A visible note says completion is not tracked.
  - There are no checkmarks, no current step and no progress.
- **Library:**
  - All reviewed books.
  - Language and discipline filters use the new `ChipGroup` component (a wrapping radio group with arrow-key navigation), with counts.
  - Results are announced politely; an empty state has a "Reset filters" button.
  - Links open in a new tab with `rel="noopener noreferrer"` and a descriptive accessible name.
- **Actions:** open the AI Tutor (`onNavigate('ai', 'tutor')`), and jump to the library.

## Known limitations

- "Open MaterialSwap" goes through the same handler as the legacy page. If the Tutor restores a saved conversation, it keeps that conversation's mode (existing Tutor behaviour).
- In the review fixture, total XP stays at the synthetic gamification value after a claim; real gamification reloads from the server, as before.
- The roadmap has no destinations per stage in the existing data, so stages are informational.
