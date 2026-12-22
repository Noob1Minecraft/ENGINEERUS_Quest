# Engineerus Quest V12 — Phase 4B: messages, composer, suggestions, guided follow-ups

Status: ready for owner review. Phase 4C has not started.
Builds on [v12-phase4a.md](v12-phase4a.md) and [v12-tutor-inventory.md](v12-tutor-inventory.md).

## What did not change

- **Production path.** `AIAssistantTab`, `TutorController`, `App` and `applicationChrome` are untouched in 4B.
  - The production build is byte-identical to 4A: CSS `c7aac038…`, `index-DdA5LBiZ.js` 517.62 kB, `AIAssistantTab--BcymaMN.js` 186.13 kB.
  - No V12 identifiers are in `dist`.
- **Behaviour.** The module switcher keeps its order, its location and its handler. History, the message handlers, retry, drafts and saved notes all run through the original state owner.
- **Server.** No server, prompt, auth, schema or API change. There is still no streaming: the server returns one JSON reply per request.

## Server contract findings (what "guided" can honestly mean)

- `POST /api/module` returns `response_type: "completion" | "off_topic_redirect"`. It does **not** return the teaching mode, hint level or lesson stage.
- The server decides the teaching mode per request in `server/ai/tutor/taskRouter.ts` (`planTutoring`), based on the learner's wording:
  - modes: `hint` (levels 1–3), `step_by_step`, `check_my_solution`, `quiz_me`, `full_explanation`;
  - the plan is anchored to the learner's last substantive TUTOR AI task;
  - anti-leakage checks run in `pipeline.ts`.
- The API accepts an optional `tutor_mode` field, but the existing client handler never sends it. Using it would mean changing `handleSendPrompt`, which this phase must preserve, so V12 does not use it. That is an owner decision for later.
- Therefore V12 shows **no** hint counters, stages or progress, and the Phase 1 `TutorHintPanel` (hint *n* of *m*) is deliberately not used: the server provides no such data.

## Guided follow-ups (TUTOR AI only)

A row titled "Продолжить с тьютором" appears under the latest completed TUTOR AI reply. Each button sends an **ordinary learner message** through the unchanged send handler. The phrases are ones the server's router already recognises as follow-ups to the current task:

| Control | RU | KK | EN | Server plan (tested) |
|---|---|---|---|---|
| Hint | Дай подсказку | Ишара | Give me a hint | `hint`, follow-up, anchored |
| Next step | Покажи следующий шаг | Келесі қадамды көрсет | Show the next step | `step_by_step`, follow-up, anchored |
| Explain | Объясни проще | Толығырақ түсіндір | Explain simpler | `hint` (higher level), follow-up |
| Check my solution… | Проверь моё решение: | Шешімімді тексер: | Check my solution: | prefix only → `check_my_solution` once the learner adds their work |

- `tests/fixtures/v12-tutor.cases.tsx` imports the real `planTutoring` (read-only) and asserts every mode above in all three languages. It also asserts that no one-tap control routes to `full_explanation`.
- There is deliberately **no "show full solution"** button: the hint-first policy stays server-led.
- **When the row is shown:** only when all of these hold —
  - the selected module and the conversation module are TUTOR AI;
  - the last message is a completed, non-transient TUTOR AI reply;
  - the conversation has at least one learner message;
  - nothing is sending.
- **Drafts:** the existing handler clears the composer on send, so the three one-tap buttons hide while a draft exists. "Check my solution…" puts its prefix in front of the draft, moves focus to the composer and places the caret at the end.
- **Accessibility:** the row is `role="group"`, labelled by its heading and described by "Кнопка отправляет этот текст в текущую беседу." On mobile that description is visually hidden but still announced.

## Message presentation

- **Reading column:** a centred column at most 820 px wide, with the transcript scrolling under the composer.
- **User messages:** right-aligned accent-subtle bubble, time stamp.
  - Sending: dimmed bubble with a spinner and "Сохранение…".
  - Failed: dashed danger bubble, "Сохранение не подтверждено", and an inline **Retry** with a screen-reader note that retrying reuses the same request. Verified in the browser: both POSTs carry the same `Idempotency-Key` and no duplicate message appears.
- **Replies:** module avatar (the module's own icon), author = module label, time, +XP when the server reports it, markdown body, and Copy / Save solution. With a mouse the actions are dimmed until hover or focus (the latest reply's actions stay visible); on touch they are always visible.
  - The markdown renderer is the same as legacy: `ReactMarkdown` with no plugins. Typography covers lists, headings, code, pre, quotes and links.
- **Off-topic redirects** (transient): warning tint, an "Вне инженерной темы" badge, no actions, as before.
- **Dividers, derived from message fields only:**
  - a calendar-day divider (Сегодня / Бүгін / Today, otherwise the date; Kazakh month names written out manually);
  - a module divider ("Модуль: MaterialSwap") when a message's module differs from the previous message's.
- **Accessibility:**
  - each message is an `article` labelled "Ответ TUTOR AI, 19:08" or "Ваше сообщение, 19:08";
  - the list is labelled "Сообщения беседы";
  - the thinking indicator is a `role="status"` region.

## Module context

- **Switcher:** unchanged from 4A (five radios, same order and place). Radios now have ids so other controls can focus them.
- **Composer target chip:** "Отправка в PatentCraft" names where the next message goes. It turns teal when that differs from the conversation's module, and clicking it focuses the selected module radio.
- **Note line:** on mobile it shows only when it carries information (a module change, or the EngiMatch section link); on desktop it always shows.
- **Welcome:** module-aware. The icon, "Module · description" and the suggestions all follow the selected module.
  - TUTOR AI keeps "Тьютор подскажет следующий шаг, а не готовый ответ". This matches the server's default hint mode.
  - Other modules say "ответит модуль …".

## Composer

- **Layout:** one rounded box. The auto-growing textarea (up to ~7 lines) sits on top; below it are the attachment picker trigger, the target chip, the hint "Enter — отправить, Shift+Enter — новая строка" (hidden on phones), and Send (an icon only on phones).
- **Keys:** Enter sends and Shift+Enter adds a new line, as before. IME composition is respected (`isComposing`). Send is disabled while sending or when empty, and shows a spinner while sending.
- **Attachments:** chips with file and image icons and a remove button. The picker panel itself is still the legacy one (4C).

## Loading, error, retry

- **Loading messages:** skeleton rows instead of a spinner line.
- **Sending:** an animated three-dot indicator plus the legacy text "Проверяю условия и готовлю инженерный ответ…" (animation is disabled under reduced motion by `base.css`). There is no fake progress.
- **Errors:** the error alert now sits directly above the composer.
  - If the failed message is in the open conversation, the Retry lives on that message and the alert only explains, so there are no duplicate buttons.
  - If not (for example after switching conversation), the alert carries the Retry.

## Mobile

- **Header:** "ИИ-Тьютор" stays on one line beside the toggle, which uses short labels on phones (Чат | Сохранённые · n).
- **Guided row:** one swipeable line.
- **Message actions:** fit on one line.
- **Touch targets:** all Tutor controls are ≥44 px under a coarse pointer.

## Verification

- **TypeScript:** passes.
- **Tests:**
  - `tests/v12-tutor.test.ts`: **23/23** (16 from 4A, plus 7 new for 4B).
  - Full suite under the network guard: **577 tests, 576 pass, 1 fail**. The failure is the pre-existing title test, failing since the baseline. No network was blocked.
- **Build:** byte-identical to 4A (above).
- **Browser (local fixtures only), all verified:**
  - module switching, including arrows, Home, End and the target chip;
  - opening a conversation, which restores its module;
  - a guided hint send, and draft-hiding;
  - the "Check my solution" prefix and focus;
  - a mid-conversation module change producing a module divider;
  - send, loading, completion;
  - failure followed by retry with the same `Idempotency-Key` and no duplicate.
- **Touch and text audit (375 px, coarse pointer):** 0 visible controls under 44 px (only the legacy picker's two `sr-only` file inputs are reported). Minimum text is 12 px, and there is no horizontal overflow.
- **Contrast (both themes, real computed colours):** every new text pair is ≥4.5:1. The lowest is the guided help text in light at 4.65; the day divider was raised from 4.12 to 6.01.
- **Screenshots:** `build/v12-validation/tutor4b/` (14 images):
  - desktop 1440: light guided; dark module divider; light welcome for EngiLegal; dark error with retry; light loading; dark English guided;
  - tablet 1024: light guided;
  - mobile 375: light guided; dark divider; light check-my-solution with a draft; dark error with retry; light welcome; light Kazakh guided; dark guest.

## Mock vs. real data

- **Real:** all text, states and actions come from the existing controller.
- **Synthetic:** the `?tutor=demo` overlay (localhost DEV only) answers with fixed text labelled "[Демо-ответ фикстуры, не ИИ]". Its `response_type` is now `completion`, matching the server contract. The base fixture's chats and messages are Russian in every UI language.

## Limitations

1. The guided controls are language-specific phrases. If the learner's UI language differs from the conversation language, the server still detects the language from the message text, as for any typed message.
2. "Объясни проще" / "Explain simpler" can turn into a full explanation after two or more follow-ups. That is the server's existing rule (`MORE` with `completedFollowUps ≥ 2`), not a UI choice; the button copy promises nothing more.
3. There is no "quiz me" control: the Russian phrasing that triggers quiz mode is not anchored to the current task by the router, so the behaviour would differ by language.
4. The legacy attachment picker panel styling, saved-solutions refinement, focus after deleting the focused chat, and the remaining responsive polish are scheduled for 4C.
5. Older-message and older-chat paging are wired but not exercised, because the fixtures have one page.
