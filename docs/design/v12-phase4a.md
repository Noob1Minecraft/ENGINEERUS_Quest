# Engineerus Quest V12 — Phase 4A: AI Tutor shell, five-module switcher, history and chat layout

Status: ready for owner review. Phases 4B and 4C have not started.
Companion inventory: [v12-tutor-inventory.md](v12-tutor-inventory.md), which documents the original Tutor, its state owners, endpoints and interactions.

## Approach

- `AIAssistantTab` is still the **only** state owner. It gains one optional prop, `renderV12(controller)`, evaluated **after all hooks**.
  - When the prop is absent (production), the legacy JSX renders unchanged.
  - A test hashes the legacy `return (` block: it is byte-identical to the Phase 3 snapshot (`d29545a7…`).
- `TutorController` (`src/components/tutorController.ts`) is a typed view of existing state and handlers. Nothing new talks to the server.
- `App` passes `renderV12` only when the DEV-only chrome slot `Tutor` exists (`v11Chrome = import.meta.env.DEV ? chrome : undefined`). The V12 Tutor is reachable only through `v12-app-preview.html`.

## Original module mapping (preserved)

| # | id | Label | Icon | RU description |
|---|----|-------|------|----------------|
| 1 | `tutor` | TUTOR AI | GraduationCap | Инженерный помощник |
| 2 | `material` | MaterialSwap | Layers | Материалы и стандарты |
| 3 | `patent` | PatentCraft | Cpu | Патенты и формулы |
| 4 | `engi_legal` | EngiLegal | ShieldCheck | Стандарты и нормы |
| 5 | `engi_match` | EngiMatch | Users | Команда и проекты |

The order comes from `Object.keys(MODULE_CONFIG)`, and a test pins it.

Switching calls the original `setSelectedModule(id)`, exactly as before:
- the chosen module applies to the **next message** in the current conversation;
- opening a saved conversation restores that conversation's module.

## Five-module switcher

- **Desktop (≥1024 px):** one row of five equal cards near the top, each with icon, label, description and a selected check. Below 1280 px the descriptions are hidden and the selected module's description is shown on the line underneath.
- **Mobile and tablet (<1024 px):** a single horizontally swipeable strip of five pills with scroll-snap and an edge fade. All five stay in the DOM and are reachable by swipe, Tab and arrow keys, and the selected pill is scrolled into view (the strip scrolls, the page does not). The line underneath names the current module.
- **Semantics:** `role="radiogroup"` with five `role="radio"` items, `aria-checked`, roving tabindex, and Arrow/Home/End keys.
- **Feedback when the selected module differs from the conversation's module:** "Следующее сообщение будет отправлено в модуль …".
- **EngiMatch:** selecting it shows "Открыть раздел EngiMatch", which goes to the existing standalone section via `onNavigate('engimatch')`. The sidebar, the More sheet and Ctrl/⌘K entries for EngiMatch are unchanged.

## Layout

- **Header:** eyebrow, h1, a Chat | Saved (count) segmented control, and a Full-screen toggle (desktop).
- **Persistence error:** an Alert showing the original error text, with **Retry** when `failedSubmission` exists. Retry reuses the same request id, as in the original.
- **Guest:** an info Alert ("Беседы не сохраняются без входа") with Sign in, which opens the existing auth dialog. There is no history list and no New chat button, matching the original guest rules.
- **Workspace:**
  - Desktop: a 272 px history panel next to the chat. The panel can be hidden.
  - Mobile: history opens in a bottom sheet from the conversation-bar button. The sheet renders its list only while open.
- **History rows:** title, module, a current marker (`aria-current`), and a ⋯ menu with Rename and Delete. Both use the original dialogs' logic (`handleRenameChat` and `handleDeleteChat`) in V12 Dialogs. "Load older chats" uses the original cursor paging.
- **Conversation bar:** title, conversation module and New chat.
- **Transcript:** keeps the original `transcriptRef` and `messagesEndRef`, so the original auto-scroll and older-message paging work unchanged.
  - Prompt suggestions show only for a fresh conversation (≤1 message), as before. A click sets the prompt and sends it, as before.
  - Messages are a 4A baseline, refined in 4B: user bubble, delivery states (Saving… and "Save not confirmed"), AI card with markdown, module badge, time, +XP when present, and Copy / Save solution.
  - Transient off-topic replies get a warning tint and no actions, as before.
  - Loading uses the original text: "Проверяю условия и готовлю инженерный ответ…".
- **Composer:** the existing `AiAttachmentPicker` (behaviour unchanged; trigger recoloured with V12 tokens, panel restyled in 4C), attachment chips with remove, and an auto-growing textarea. Enter sends and Shift+Enter adds a new line, as before. Send is disabled while loading or when the text is empty.
- **Saved view (baseline, refined in 4C):** search, a module filter with counts, clear all, and cards with copy, download .txt and delete, all using the original localStorage notes.
- **Timestamps:** ISO values are formatted for the UI language, with manual Kazakh month abbreviations as in Phase 2. Non-ISO strings are shown as-is.

## Preserved interactions (all through the original handlers)

| Interaction | Original handler or state | Verified |
|---|---|---|
| Select module (5) | `setSelectedModule` | browser: all 5, plus test |
| Send (button / Enter / preset) | `handleSendPrompt(text?)` → `POST /api/module` + `Idempotency-Key` | browser (demo fixture) |
| Optimistic message → canonical merge | `createOptimisticUserMessage`, `mergeCanonicalMessages` | browser: order correct, no duplicate |
| Persistence error and retry | `persistenceError`, `failedSubmission` | browser (no-overlay 501) |
| New chat | `createChat` → `POST /api/chats` | browser |
| Open conversation (restores its module) | `selectSession` | browser |
| Rename / delete | `handleRenameChat` / `handleDeleteChat` → `PATCH` / `DELETE /api/chats/:id` | browser (demo fixture) |
| Older chats and older messages | cursor paging | wired; not exercised (fixture has one page) |
| Auto-title after first message | `buildConversationTitle` (original) | browser |
| Copy / Save solution / saved notes | `copyText`, `toggleSave`, localStorage notes | browser |
| Attachments | `AiAttachmentPicker`, `onSelect…Context` | wired; full check in 4C |
| Drafts per user and conversation | original effect | unchanged |
| Full screen | `isFullscreen` | wired |
| Quest triggers after send | original post-send logic | unchanged (server values) |

## Mock data vs. real data

- `?fixture=user|guest` is the base V11 fixture (localhost DEV only). It returns three chats, two messages, and 501 for PATCH, DELETE and `POST /api/module`.
- `?tutor=demo` is the **new** V12 overlay (localhost DEV only, throws elsewhere). It answers chat create, rename and delete, and `POST /api/module`, in the exact shapes the client already consumes.
  - Replies are fixed text labelled **"[Демо-ответ фикстуры, не ИИ]" / "[Fixture demo reply, not AI]"**. No AI provider is called, and cross-origin requests pass through untouched.
- The header's "Демо" badge marks fixture sessions, as in earlier phases.

## Verification

- **TypeScript:** `tsc --noEmit` passes.
- **Tests:**
  - `tests/v12-tutor.test.ts`: 16/16.
  - Full suite under the network guard: **570 tests, 569 pass, 1 fail**. The failure is the pre-existing `browser title uses the Engineerus Quest product name` test, failing since the baseline. No network was blocked.
- **Build:** passes.
  - Production CSS is unchanged (`c7aac038…`), and no V12 identifiers are in `dist`.
  - The main JS stays at 517.62 kB.
  - `AIAssistantTab` chunk: 186.13 kB, including the inert controller branch, which runs only when the DEV slot passes `renderV12`.
- **Touch and text audit (375 px, coarse pointer):**
  - 0 visible controls under 44 px. The only "small" items are the legacy picker's two `sr-only` file inputs, which are opened by buttons.
  - Minimum text is 12 px, and there is no horizontal overflow.
- **Screenshots:** `build/v12-validation/tutor4a/` (12 images):
  - 1440 light (conversation with a demo reply) and 1440 dark (new MaterialSwap chat with suggestions);
  - 1024 light (PatentCraft, collapsed descriptions);
  - 375 light and 375 dark (EngiMatch with its section link);
  - 375 history sheet;
  - guest at 1440 and 375;
  - error with retry (1440), loading (1440);
  - saved empty (1440), saved dark (375).
  - Kazakh at 375 was checked in the browser pane.

## Limitations (known, not regressions)

1. "Open MaterialSwap" from Quests may land on the restored conversation's module. `loadPersistentChats` calls `setSelectedModule(session.module)` after `initialModule`, which is existing behaviour and unchanged.
2. After deleting the conversation whose ⋯ menu had focus, focus returns to the document start, because the trigger no longer exists. 4C will move focus to the history list.
3. On 375 px the header, segmented control and module strip take about 250 px, which leaves about 350 px of transcript. 4C will compact this (for example, the h1 and segmented control on one row).
4. The attachment picker panel still uses legacy light styling (only its trigger is recoloured). Restyling it is 4C scope.
5. Message presentation, guided-hint UI and the composer are 4A baselines. 4B refines them using only existing contracts: there is no streaming, and hints and anti-leakage are server-side.
6. Session titles and messages in the fixtures are Russian regardless of the UI language. That is fixture data, not UI copy.
