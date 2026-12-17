# Engineerus Quest V12 — Phase 4C: complete AI Tutor (attachments, saved solutions, focus, mobile)

Status: ready for owner review. With 4C the V12 AI Tutor frontend is complete.
Builds on [v12-phase4a.md](v12-phase4a.md), [v12-phase4b.md](v12-phase4b.md) and [v12-tutor-inventory.md](v12-tutor-inventory.md).

## Unchanged

- Server logic, prompts, API contracts, auth and Supabase.
- `AIAssistantTab` (state owner and legacy JSX), `TutorController`, `App`, `applicationChrome`, and the legacy `AiAttachmentPicker` used in production. None of them are modified in 4C.
- The five-module switcher (Tutor AI · MaterialSwap · PatentCraft · EngiLegal · EngiMatch): same order, location and handler. The four mobile tabs (Home · Quests · Tutor · More) are unchanged.
- Nothing new is sent to the AI. There is no streaming, AI progress or lesson stage.

## 1. Attachment picker (`src/design/v12/tutor/AttachmentPickerV12.tsx`)

The V12 Tutor now uses its own picker. Production keeps the legacy one, so production behaviour is unchanged.

**Same contract as the legacy picker:**
- same props;
- same endpoints: `listDocuments`, `listImages`, `uploadDocument`, `uploadImage`;
- same accept lists, asserted against the legacy file by a test;
- only `ready` files are listed, and at most **3** images;
- choosing a document closes the picker;
- an upload that comes back `processing` is not attached and shows the legacy "processing" text.

**New presentation:**

| Area | V12 behaviour |
|---|---|
| Trigger | Paperclip button with a count badge for attachments; the accessible name includes the count. |
| Pop-up | A non-modal dialog anchored above the trigger (fixed position, so the scrolling workspace never clips it). On phones (<640 px) it becomes a bottom sheet with a backdrop. Focus moves to the active tab on open. Escape, the backdrop, ✕ or Done close it and return focus to the trigger; a press outside closes it, as in legacy. |
| Tabs | Document \| Images, with selected counts (V12 Tabs, arrow-key navigation). |
| Upload | A drop zone with a button, drag-and-drop, and the accepted formats and limits stated (PDF/DOCX/TXT/Markdown up to 10 MB; JPEG/PNG/WebP up to 8 MiB). |
| Validation | Files are checked before upload with the app's **existing** validators (`validateDocumentSelection` / `validateImageSelection`, already used by Documents & Images), so an invalid file never uploads. This is a client-side early check; the server limits are unchanged. |
| Previews | **Metadata**, because the API has no preview endpoint: format, size, page count (documents), pixel dimensions (images), date — in a readable meta line (≥12 px), with a document or image icon tile. While a file uploads, a **local in-browser thumbnail** of the chosen image (object URL, revoked afterwards) is shown with an indeterminate bar. |
| Loading | Skeleton rows on first load, a spinner on reload; "Show more" pages the image library through the existing `cursor` parameter. |
| Errors | List failure: an alert with **Retry**, which reloads the same endpoint. Upload failure, processing and limit messages are announced as alerts or status. At 3/3 the remaining images and the upload button are disabled, with an explanation. |
| Footer | A live summary ("Документ: … · Изображения: 2/3") and Done. |

## 2. Saved solutions

**Same handlers as legacy:** copy, download `.txt`, delete, clear all (with the legacy browser confirmation), search, module filter.

**New presentation:**
- a title, and a storage fact taken from the real constants: "on this device only, up to 90 days, at most 50";
- a sticky search and filter bar with per-module counts and a live result count ("Показано 1 из 4");
- **match highlighting** in questions;
- a single readable column of cards: module, date, question (h3), and the **full markdown answer**. Long answers start collapsed behind "Показать полностью", with `aria-expanded` and `aria-controls`; legacy always showed the full text, and it remains one click away;
- labelled Copy / Download .txt / Delete buttons;
- empty states: "no saved solutions" with Ask the AI, and "nothing found" with **Reset filters**;
- **guests** are told that unsaved notes do not survive a reload, which is true: storage needs an account;
- after deleting a note, focus moves to the next card, else the previous, else the search field.

## 3. Focus after deleting a conversation

Legacy moved focus with refs that exist only in the legacy markup, so in V12 focus used to fall to the top of the page. V12 now:

| Case | Focus goes to |
|---|---|
| Deleting the **active** chat (desktop panel or mobile sheet) | the newly active chat in that list |
| Deleting another chat | the row that took its place (or the previous one) |
| Phone with the sheet closed | the conversation title (`h2`, focusable) |
| No chats left | New chat |

A cancelled or failed delete leaves focus with the dialog's own restore. Covered by two interactive jsdom tests and checked in the browser on desktop and in the mobile sheet.

## 4. Mobile 320 / 375 / 768

- **Phones (<640):**
  - the Chat/Saved toggle becomes a labelled icon pair (accessible names "Инженерный чат", "Сохранённые · n"), sharing one row with the module strip;
  - the page heading stays for screen readers but is visually hidden; the Tutor tab is highlighted and the header names the page;
  - the strip fades at both edges;
  - the composer is **one row** (attach · text · send); the target-module chip appears only when it differs from the conversation's module, because the strip already shows the selection;
  - tighter padding.
- **320 px:** smaller toggle text and module padding. Conversation height at 320×640 grew from 243 px to 298 px, with no horizontal overflow at any width.
- **768 px:** the history sheet, the strip and the two-row composer (unchanged from 4B) are kept; the picker is anchored above the composer.

## Verification

All checks used local synthetic fixtures. Nothing was sent to a server or AI provider.

- **Fixtures (`?tutor=demo`, localhost DEV only).** These were added in 4C:
  - **Attachments:**
    - a private library of ready, processing and failed files, with paged images;
    - uploads that become ready, or stay processing when the file name contains "processing";
    - `&attach=fail` for the error state.
  - **Paging:** two-page chat and message lists.
  - **Saved solutions:** `&saved=demo` seeds labelled demo notes through the app's own `storeSavedAiNotes` (same key, version and retention).
  - **Bug fix:** the overlay no longer runs `JSON.parse` on `FormData` uploads.
- **Browser checks:**
  - all five module switches;
  - New chat; history pagination (older chats); message pagination (older messages);
  - rename (focus returns to the menu trigger);
  - delete of the active and of another chat, on desktop and in the mobile sheet;
  - send with an attached document (`document_id` reaches the unchanged request; attachments clear after sending, as in legacy);
  - a guided follow-up;
  - Retry (same `Idempotency-Key`, no duplicate message);
  - guest restrictions (no history or New chat, sign-in note, saved-notes note).
  - Picker: select, the limit, Show more, upload ready / processing / invalid, Escape, backdrop.
  - Saved: search highlighting, filter, reset, expand, delete with focus, download.
- **Tests:**
  - `tests/v12-tutor.test.ts`: **33/33**. The 10 new tests include interactive jsdom tests of the picker (open and focus, ready-only lists, choose and close, paging, limit, Escape, invalid / ready / processing uploads, failed list and Retry), the saved view, and focus after delete.
  - Full safe suite under the network guard: **587 tests, 586 pass, 1 fail**. The failure is the pre-existing title test, failing since the baseline.
- **Build:** TypeScript passes. The production build is **byte-identical to 4A/4B**: CSS `c7aac038…`, `index-DdA5LBiZ.js` 517.62 kB, `AIAssistantTab--BcymaMN.js` 186.13 kB, and no V12 identifiers in `dist`. There is no diff in any production-path file (`src/components`, `App.tsx`, `utils`, `documents`, `images`, `ai`, `server`, `supabase`, package files) since 4B.
- **Touch and text audit** (coarse pointer; chat, picker and saved views at 320, 375 and 768 px): **0** controls under 44 px, minimum text **12 px**, no horizontal overflow.
- **Contrast** (real computed colours; picker and saved text in both themes): all pairs ≥ 4.5:1. The lowest is 5.35 (light limit note and Clear all); dark ≥ 7.18.
- **Screenshots:** `build/v12-validation/tutor4c/`. Desktop 1440, tablet 768, phones 375 and 320, light and dark, RU/KK/EN. Covers the picker (documents, images with selection, uploading, error), saved solutions (expanded, search, English), and chat.

## Limitations

1. There is no server preview endpoint, so the picker shows metadata. Thumbnails exist only for a file while it is uploading from this device.
2. "Clear all" still uses the legacy handler's browser confirmation dialog. Replacing it with a V12 dialog would mean changing the state owner.
3. The demo fixture does not remember uploads between requests, so after reopening the picker a just-uploaded file shows as attached (count and chips) but not in the list. Real servers list it once it is ready.
4. Saved solutions live in this browser's localStorage (existing behaviour); guests cannot keep them.
5. On phones the page heading is visually hidden (still announced); the header's page name may truncate at 320 px.
