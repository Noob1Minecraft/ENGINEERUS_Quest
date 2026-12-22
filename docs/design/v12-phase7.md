# Engineerus Quest V12 — Phase 7: Messages / Direct Chat

The feature inventory, written before implementation, is in `v12-messages-inventory.md`.

## Implementation

- **`DirectChatTab`:**
  - gets an optional `renderV12(controller)` placed after every hook;
  - its legacy JSX is byte-identical (SHA-256 `3a8cde7c…`, enforced by a test);
  - without the prop, production renders exactly as before.
- **`src/components/chatController.ts`:**
  - `ChatController` is a typed view of the owner's state and handlers: conversations, selection, messages, draft, submit, loading/sending/error, the start dialog, candidates and `startConversation`;
  - it reuses the legacy copy (`ChatCopy`).
- **`src/design/v12/chat/`:**
  - `MessagesV12.tsx`, `chatCopy.ts` (RU/KK/EN for V12-only strings) and `chat.css` (tokens only).
  - **Desktop:** a 320 px inbox beside the transcript and composer, filling the viewport so only the lists scroll and the composer stays visible.
  - **Tablet:** a 280 px inbox.
  - **Phones (< 768 px):** one pane at a time.
    - Opening a conversation moves focus to its heading.
    - "К диалогам" (a 44 px Back control) returns to the inbox and focuses the current row.
    - V12 keeps only this *view* state; the owner's selection is not cleared, so background polling cannot re-open a conversation.
  - **Inbox:**
    - avatar initial, name, last-message time (HH:MM today, otherwise the date), preview with "Вы:" for your own last message, unread badge, and the unread total;
    - `aria-current` marks the open conversation.
  - **Transcript:**
    - `role="log"` with polite announcements;
    - day separators (Сегодня / Вчера / date), own and incoming bubbles, HH:MM, and "изменено" when the API's `edited_at` is set;
    - consecutive messages from one sender are grouped.
  - **Composer:**
    - the same single-line input, `maxLength` 4000, trimming and disabled state as legacy;
    - a hint row ("Enter — отправить · new messages load automatically");
    - a character counter appears near the limit.
  - **Start dialog:** the V12 `Dialog` (focus on Close, Escape returns focus to the trigger), showing the eligible contacts with project and role.
  - **States:** guest (sign-in through `onRequireAuth`), loading skeleton (`role=status`), empty inbox with "Начать разговор", "choose a conversation" placeholder, and the legacy error alert.
- **Integration:**
  - A chrome slot `Messages` was added in `applicationChrome.ts` and `ApplicationChromeV12.tsx`.
  - App passes `renderV12` only when the DEV chrome slot exists, and adds `v12-chat-main` for the full-height layout.
  - The CSS is imported in `preview.tsx`; `@source not` lines keep docs and tests out of production CSS.
  - The entry points are unchanged: sidebar, More sheet, Ctrl/⌘K, and Projects → recruitment and requests "Написать" (via `initialConversationId`).
  - The mobile tabs remain Home · Quests · Tutor · More.
- **Fixture** (`?chat=demo|empty|fail|slow`, localhost DEV only):
  - in-memory synthetic conversations in the real API shapes;
  - send, read and create change the state;
  - the first message to Арман gets a scripted reply on the next poll;
  - sending the text `fail` returns 500.

## Verification

- **Typecheck:** PASS.
- **Production build:** PASS.
  - CSS `index-*.css` hash `c7aac038719a4918` is **unchanged**.
  - No V12 identifiers in `dist`.
  - Main chunk 517.67 kB (unchanged); `DirectChatTab` chunk 11.75 kB.
- **Tests:**
  - new `tests/v12-messages.test.ts`: 11/11;
  - existing messaging tests (direct-chat-api, direct-chat-ui, i4, i6, pre-i5, beta-event, product-analytics): 34/34;
  - full safe suite: **629 tests, 628 pass, 1 pre-existing failure** ("browser title uses the Engineerus Quest product name", present since before V12).
- **Real interactions (browser, synthetic fixture):**
  - select → messages + mark read;
  - send → appended, draft cleared;
  - failed send → error shown, draft kept;
  - poll (window focus) → incoming reply;
  - start dialog → create → selected;
  - Projects → "Написать" → Messages with that conversation open.
- **Screenshots:** `build/v12-validation/chat7/` (33).
  - 1440 px light/dark: conversation, second conversation, start dialog, send error, EN, KK, loading, error, empty, guest.
  - 768 px.
  - 375 px light/dark: inbox, conversation, EN, KK, empty, loading, error, guest, dialog.
  - 320 px light/dark: inbox, conversation, guest, empty.
- **Touch / text / overflow audit:** 20 pages (inbox, thread, dialog, empty, guest × 320/375/768/1440).
  - 0 targets under 44 px;
  - minimum text 12 px;
  - no horizontal overflow.
- **Contrast** (computed colours): light ≥ 4.67 (disabled Send; enabled text ≥ 5.2), dark ≥ 4.97; placeholder 5.25 / 5.63.
- **Keyboard:**
  - Tab reaches Start → rows → input → Send with a visible focus ring;
  - Enter on a row opens it and focuses the heading;
  - the dialog traps focus and Escape returns it to the trigger;
  - phone Back returns focus to the row.

## Known limitations (existing behaviour, not changed)

- There is no "load older messages": the UI loads the first page (50 messages, 25 conversations). The API cursor exists, but the component never used it.
- Block and unblock exist in the API client but have no UI. No search, attachments, typing indicators or read receipts exist.
- Errors are one generic message with no Retry button. Polling (15 s, backoff up to 60 s, and on focus or visibility) retries reads; user actions can be repeated.
- After opening a conversation, its unread badge in the list clears on the next list refresh (poll or send), because the legacy component does not refresh the list after marking read.
- When the conversation list fails to load, the empty-inbox text appears together with the error, as in legacy (the owner exposes no separate "load failed" state).
- The participant role in the header is always "Участник проекта" (legacy text). The conversation carries only `created_from_project_id`, with no project title.
- The KK/EN screenshots show synthetic fixture *data* in Russian; only the UI follows the language setting.
