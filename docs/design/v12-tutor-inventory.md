# AI Tutor — inventory before the V12 redesign (Phase 4)

Source: `src/components/AIAssistantTab.tsx` at snapshot `b2e2226`, mounted by `src/App.tsx` when `activeTab === 'ai'`. Inspected read-only before any Phase 4 edit.

## Original module mapping (preserved exactly)

`MODULE_CONFIG` order, which is also the order of the horizontal switcher:

| # | id | Label | Description RU / KK / EN | Icon |
|---|---|---|---|---|
| 1 | `tutor` | TUTOR AI | Инженерный помощник / Инженерлік көмекші / Engineering assistant | GraduationCap |
| 2 | `material` | MaterialSwap | Материалы и стандарты / Материалдар мен стандарттар / Materials and standards | Layers |
| 3 | `patent` | PatentCraft | Патенты и формулы / Патенттер мен формулалар / Patents and formulas | Cpu |
| 4 | `engi_legal` | EngiLegal | Стандарты и нормы / Стандарттар мен нормалар / Standards and codes | ShieldCheck |
| 5 | `engi_match` | EngiMatch | Команда и проекты / Команда мен жобалар / Teams and projects | Users |

- **What switching does:** pressing a module calls `setSelectedModule(id)`. This changes the module used for the next message in the current conversation; it does not create or switch conversations.
- **Initial module:**
  1. App's `selectedAiModule`, passed as `initialModule` (set by `onNavigate('ai', module)` from Quests or the Dashboard).
  2. On load, the restored conversation's module overrides it (`setSelectedModule(session.module)`).
  3. Selecting a conversation also sets that conversation's module.
- **EngiMatch** is both Tutor module 5 and a separate app destination (`engimatch`, EngiMatchTab), and both stay.

## State owner and inputs

- **State owner:** `AIAssistantTab` owns all Tutor state.
- **App passes in:** `user`, `authenticatedUserId`, `lang`, `onUpdateUser`, `onCompleteQuest`, `initialModule`, `documentContext` and its select/clear callbacks, and `imageContext` and its select/clear callbacks.
- **App remounts the Tutor** whenever the signed-in user changes (`key={auth.user?.id ?? 'signed-out-ai'}`).

## Interactions

| Area | State / handler | API / storage |
|---|---|---|
| Conversation list | `sessions`, `activeSessionId`, `sessionCursor`, `loadOlderSessions` | `GET /api/chats?limit=20` (+ `cursor`). If the account has none, `POST /api/chats {module:'tutor', title:'New conversation'}` |
| Restore the active conversation | effect on `activeSessionId` | `sessionStorage` key `activeChatStorageKey(userId)` |
| Messages | load only the selected conversation, then `loadOlderMessages` | `GET /api/chats/:id/messages?limit=50` (+ `cursor`); merged with `mergeCanonicalMessages` |
| Draft | `promptText`, saved per conversation | `loadChatDraft` / `storeChatDraft` / `clearChatDraft` (localStorage, keyed by user + conversation) |
| New chat | `handleCreateNewChat` | `POST /api/chats {module: selectedModule}` |
| Rename | `renameTarget`, `newTitleInput`, `handleRenameChat` (1–200 characters) | `PATCH /api/chats/:id {title}` |
| Delete | `deleteTarget`, `handleDeleteChat` | `DELETE /api/chats/:id`; clears that conversation's draft and active-chat key |
| Send | `handleSendPrompt(text?, retry?)` | Optimistic user message → automatic title (`PATCH`) if the conversation is untitled → `POST /api/module {session_id, module, text, lang, document_id?, image_ids?}` with `Idempotency-Key` |
| Off-topic reply | `isOffTopicRedirectResponse` → `transientMessages` | Shown, but never saved as a real message |
| Failure and retry | `failedSubmission`, `persistenceError`; the Retry button calls `handleSendPrompt(undefined, failedSubmission)` with the **same** request id | Re-reads saved messages and marks the optimistic message as failed if the server did not save it |
| Progress side effects | `onUpdateUser(xp, level, streak, counts, modules_used)`, then quest completion (`first_contact`, `material_scout`, `module_explorer`, `xp_hunter`, `streak_master`) | `POST /api/quests/complete` via App; a failure here never turns into a message error |
| Streaming | None: a single request returns the saved user and assistant messages | — |
| Hints and anti-answer-leakage | Server side only (Tutor pipeline: planning, deterministic guided steps, the "no numeric answer" policy). The client only displays what the server saved | — |
| Prompt suggestions | `PRESET_QUESTIONS[module][lang]`, 3 per module, shown when `messages.length <= 1`; a click sends immediately | — |
| Attachments | `AiAttachmentPicker` (documents and images from the private library, or upload new); chips can be removed; IDs are sent with the message and cleared after a successful send | Document and image APIs (owner-only) |
| Saved solutions | `savedNotes`, `handleSaveResponse` (toggle), delete, clear all (with confirmation), copy, download `.txt`, search, module filter | `localStorage` per user (`savedAiNotes`); no server |
| Copy | `handleCopyText` → `copiedId` for 2 s | Clipboard |
| Views | `activeSubView` chat / saved; `isFullscreen`; history panel (desktop) and drawer (mobile) | — |
| Loading and errors | `loading` ("Checking the conditions and preparing an engineering answer…"), message-loading state per conversation, `persistenceError` banner (storage unavailable; messages, older chats or older messages failed; create, rename or delete failed; send failed) | — |
| Auth | Guests (`authenticatedUserId` null) get no stored conversations. The first send tries `POST /api/chats`, which the server rejects for guests, so the error banner appears | Supabase session via `apiFetch` |

## Tests tied to this file

13 existing test files read `AIAssistantTab.tsx` and assert both its logic (request shapes, storage keys, retry, focus return) and its legacy markup.

## Phase 4 approach

To keep every interaction above with a single state owner and leave those tests valid:
- `AIAssistantTab` keeps all state, effects, API calls and handlers, unchanged.
- It gains one optional prop, `renderV12`. When present (DEV-only V12 chrome), the component returns `renderV12(controller)` after all hooks have run, instead of the legacy markup.
- The controller object exposes the existing state and handlers; it adds no logic.
- Production never passes the prop.
