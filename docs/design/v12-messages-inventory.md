# Engineerus Quest V12 — Phase 7 inventory: Messages / Direct Chat (before redesign)

This was a read-only audit, written before any Phase 7 UI work. It records only what exists.

## Route, state owner, entry points

- **Route:** tab `messages`. `App` renders `DirectChatTab` with `authenticated`, `currentUserId` (`account.profile.id`), `lang`, `initialConversationId` and `onRequireAuth`.
- **`DirectChatTab`** (`src/components/DirectChatTab.tsx`) owns all chat state: `conversations`, `selectedId`, `messages`, `draft`, `loading`, `sending`, `error`, the start dialog (`startOpen`, `startLoading`, `candidates`), and polling.
- **Entry points:**
  - **Navigation:** sidebar "Сообщения", the V12 More sheet and Ctrl/⌘K.
  - **Projects → recruitment:** owner "Написать" to an accepted applicant or invitee; member "Написать координатору".
  - **Projects → Requests:** "Написать координатору" (accepted application), "Написать" (accepted invitation).
  - In each case the panel calls `createDirectConversation(profileId, projectId)`, and App sets `selectedDirectConversation` and switches to `messages`. `DirectChatTab` receives it as `initialConversationId`.
  - **EngiMatch** has **no** message entry point (invite / apply only).

## API (`src/directChat/directChatApi.ts`)

| Function | Endpoint | Used by the UI |
|---|---|---|
| `listDirectConversations(cursor?)` | `GET /api/direct-conversations?limit=25[&cursor]` | yes, first page only (the cursor is **not** used) |
| `listDirectMessages(id, cursor?)` | `GET /api/direct-conversations/:id/messages?limit=50[&cursor]` | yes, first page only (**no "load older"**) |
| `sendDirectMessage(id, content, clientMessageId = randomUUID())` | `POST …/messages` `{ content, client_message_id }` | yes |
| `markDirectConversationRead(id)` | `POST …/read` | yes |
| `listDirectChatEligibleContacts()` | `GET /api/direct-chat/eligible-contacts` | yes ("Начать разговор") |
| `createDirectConversation(profileId, projectId)` | `POST /api/direct-conversations` | yes |
| `blockDirectChatUser` / `unblockDirectChatUser` | `POST` / `DELETE /api/direct-chat/blocks/:id` | **no UI** |

**Data:**
- *Conversation:* `other_user` (id, username, display_name, avatar_url), `created_from_project_id` (an id only, no title), dates, `last_message` (content, sender, time), `unread_count`.
- *Message:* `id`, `sender_id`, `client_message_id`, `content`, `created_at`, `edited_at`.

## Behaviour

- **Guest:** a sign-in screen; no data is loaded.
- **Load:** the conversation list. If nothing is selected, the selection becomes `initialConversationId`, else the **first conversation**.
- **Select:** loads messages (newest page, merged by id, sorted by time) and **marks the conversation read**.
- **Polling:** every **15 s** with backoff on failures (15 / 30 / 60 s), only while the page is visible; it also runs **immediately on window focus or when the tab becomes visible**. Each poll refreshes the list, and refreshes the open conversation's messages, marking them read only if it had unread messages.
- **Send:**
  - single-line input, `maxLength` 4000, trimmed; empty or whitespace is not sent; the button is disabled while sending;
  - on success the message is appended (de-duplicated by id), the draft cleared and the list refreshed;
  - on failure the draft is kept and the generic error is shown.
- **Start a conversation:**
  - a modal dialog (`useDialogFocus`: focus on Close, Escape closes);
  - loads the eligible contacts (people linked through a project), de-duplicated by person and project;
  - each shows name, project and "Владелец проекта" or the role title;
  - choosing one creates the conversation, refreshes the list and selects it.
- **Read / unread:** an unread count badge per conversation (accessible label "N непрочитанных"). Reading happens on open and on poll.
- **Timestamps:**
  - list: day and short month of the last message;
  - message: HH:MM.
  
  There are **no delivery or read receipts** per message, and `edited_at` is not shown.
- **Errors:** one generic localised alert. There is **no Retry button**: polling retries in the background, and user actions can be repeated.
- **Mobile:** the list hides when a conversation is selected; a back button (`aria-label` "К диалогам") clears the selection.
- **Known pre-existing quirk:** after "back", the next refresh (poll, focus) selects `initialConversationId` or the first conversation again, because of the `current ?? initial ?? first` fallback. On mobile this re-opens a conversation by itself.

## Phase 7 approach

- **Render prop:** `DirectChatTab` gets an optional `renderV12` render prop that receives a typed controller **after all hooks**. The legacy JSX stays byte-identical and remains the production path.
- **Mobile view state:** V12 keeps its own *view* state (inbox or conversation) on phones, and returns to the inbox without clearing `selectedId`, so polling cannot re-open a conversation. Selection, loading, reading, sending and polling remain the state owner's.
- **Scope:** nothing is added that the UI does not already support. There is no "load older", block, search, attachments, typing indicators or receipts.
