# Engineerus Quest V12 — Phase 5: Documents & Images

Status: ready for owner review. Phase 6 has not started.
Audit first: [v12-library-inventory.md](v12-library-inventory.md), which records the existing capabilities before any UI work.

## Approach (no functional change)

- `DocumentsTab` and `ImagesPanel` stay the state owners. Each gets an optional `renderV12` render prop that receives a typed controller **after all hooks** (`src/components/libraryController.ts`).
- The controller exposes the existing state, handlers and the components' own RU/KK/EN strings. Errors, statuses, limits and delete texts are therefore worded exactly as before.
- The legacy JSX blocks are byte-identical; two tests check SHA-256 hashes against Phase 4C.
- `App` passes the render props only when the DEV-only chrome slots `Library` / `LibraryImages` exist, so production renders the legacy library.
- On the DEV page the profile stats strip is not shown on this tab, as for the V12 Quests and Learning pages.
- No server, API, auth, Supabase or limit changes. The client validators, error-code mapping and accept lists are the original ones.

## Documents (V12)

- **Page:** header with the existing title, subtitle and privacy line. Documents | Images tabs: roving focus, arrow, Home and End keys. Both panels stay mounted, so image selection and paging survive switching tabs.
- **Upload:**
  - a drop zone with button and drag-and-drop, both calling the original `onFile`, so the same validation applies;
  - the existing limits text;
  - a live "Загрузка «file»…" state;
  - a library meter (n / 20, the server limit).
- **Status:**
  - a summary ("готово · обрабатывается · с ошибкой") derived from the list;
  - when anything is processing or uploaded, an honest note ("status updates on the next list load") with **Refresh list**, which calls the existing `load()`. There is no polling, as in legacy.
- **List:**
  - a real `<table>` (caption, `scope="col"` headers) that becomes labelled cards when its area is narrow (a container query, so it also works at 1024 px with the sidebar open);
  - name, pages, failure explanation (OCR → "upload a text-based PDF"), type, size, date and status badge;
  - **Add to AI Tutor** is enabled only for `ready` documents, as before; disabled buttons explain why to assistive tech.
- **Delete:** a V12 confirmation dialog with the original texts.
  - Cancel takes initial focus.
  - A failed delete (the owner keeps the dialog open) now shows its error **inside** the dialog instead of behind it.
  - After a delete, focus moves to the next document, else the previous, else the upload button.
- **States:** loading skeleton; empty state; list error with Retry (the original `listFailed` rule); success and error notices from the owner; guest lock screen with Sign in.

## Images (V12)

- **Header and limits:**
  - subtitle and the existing limits note (8 MiB, 24 MP, 30 images);
  - a library meter (n / 30);
  - the drop-zone upload;
  - the privacy and safety notes.
- **Selection bar** (sticky):
  - "Выбрано n из 3", or the hint, with **Add to AI Tutor** (the original `onUseWithTutor(selectedImages)`);
  - a 4th selection shows the original limit message.
- **Grid / List views** (presentation only). Tiles show:
  - name, format, size, date and status;
  - a selection toggle (`aria-pressed`). Not-ready images are disabled, and their accessible name states the status.
- **Previews:** the API has **no image content or thumbnail endpoint**. Each tile draws a box with the image's **real proportions** (from `width` / `height`) and a W×H tag, explained by a visible note. No `<img>` and no invented URL; a test checks this.
- **Paging:** "Показать ещё" uses the existing cursor `loadMore`.
- **Delete:** the same dialog pattern, with focus moving to the next tile.

## Shared fixes found during verification

1. **V12 dialogs were not centred inside the app.** Tailwind's preflight sets `margin: 0` on every element, which removes the browser's `dialog` centring. The Phase 1 showcase loads no Tailwind, so it looked correct there.
   - `.v12-dialog` now sets `margin: auto` (sheets keep their own placement).
   - This also fixes the Tutor's rename and delete dialogs.
2. **Dialog initial focus.** React's `autoFocus` does not emit the HTML attribute that `showModal()` honours. The V12 Dialog now focuses a `[data-autofocus]` control. It is used for Cancel in destructive dialogs, and for the title field in the Tutor's rename dialog.
3. **Line endings.** This repository uses `core.autocrlf=true`. Phase 5 edits keep each file in its checkout style. The V12 test helpers that read source files now normalise CRLF, so they also pass on a fresh clone.

## Legacy defect: rejected document uploads were never shown — fixed (owner-authorised, separate commit)

**Cause.** In `DocumentsTab.onFile`, the catch block ran `setError(uploadError(caught, lang))` and then `void load()`. `load()` runs synchronously up to its first `await` and calls `setError(null)`. React batches both updates in the same tick, so the server's rejection was replaced by `null` before it ever rendered. This affected the quota limit, size, type and processing failures, in production and in V12.

**Fix.** Scoped to `src/components/DocumentsTab.tsx`, 2 changed lines plus a comment.
- `load` accepts `{ keepError?: boolean }` (default `false`).
- Only the refresh after a rejected upload calls `load({ keepError: true })`, so the upload error survives the list refresh.

**Unchanged:**
- the initial load, the Retry button and the V12 "Refresh list" (`load()`) still clear errors;
- successful uploads (prepend plus success notice);
- the list refresh after a failed upload still runs;
- file limits, validators, API calls, server and contracts.

**When the message disappears.** It stays visible until:
- the next upload attempt (`onFile` clears it; success then shows the success notice);
- a delete attempt;
- Retry or Refresh list;
- or it is replaced by a failed refresh's own list error, which offers Retry. That is intentional: a failed list is the more urgent state.

**Tests:** `tests/documents-upload-error.test.ts`. It mounts the real `DocumentsTab` in jsdom with a local `fetch` stub.
- Legacy UI: rejected upload (409 `document_quota_exceeded`) → refresh (GET) → the alert still shows the quota message and the refreshed list.
- Legacy UI: a later successful upload replaces the error with the success notice.
- Legacy UI: if the refresh itself fails, the list error and Retry take over.
- V12 render path: after the rejected upload and refresh, the controller's `error` is the localised quota message, `listFailed` is false, and the list is loaded.
- Before the fix, the three "error stays visible" cases failed; after it, 4/4 pass.

**Browser checks:**
- **V12** (`?library=demo`, a file named `quota…`): POST, then GET. The quota error stays visible after the refresh, after 3 s and after switching tabs, and a later successful upload replaces it.
- **Legacy `DocumentsTab`** (V11 preview `p1-preview.html`, POST stubbed in the page to the real 409 code): POST, then GET, and the error stays visible.
- The V11 base QA fixture answers POST `/api/documents` with the *list* shape. The legacy success path then cannot read the new document and the page hits its error boundary. That is a fixture limitation, not app behaviour (the real API returns `{ document }`), and it is unrelated to this fix.

## Verification (local synthetic fixtures only)

- **Fixture `?library=demo|empty|fail|slow`** (localhost DEV only):
  - an in-memory library with ready, uploaded, processing and failed files (including OCR), and paged images;
  - the server's real error codes, triggered by file name: quota, pixel limit, broken;
  - a document whose delete fails; failing lists; 15-second slow lists.
- **Browser checks:**
  - invalid type is blocked by the original validator;
  - upload in progress, then the success notice and the new row first;
  - delete: confirm, notice, and focus moves to the next row;
  - failed delete: dialog stays open with the error inside, and the file stays;
  - Refresh calls the loader once;
  - tabs work with the keyboard;
  - **Add to AI Tutor (document)** opens the Tutor with TUTOR AI and the document chip;
  - images: paging 6 → 8; processing and failed images not selectable; 3/3 limit plus the original 4th-selection message; list view; delete; pixel-limit error;
  - **Add to AI Tutor (images)** attaches the three images, together with the existing document, which is unchanged App behaviour.
- **Tests:**
  - `tests/v12-library.test.ts`: **13/13**.
  - The five existing library UI tests (`documents-ui`, `images-ui`, `i5-management-ui`, `i6-final-polish`, `design-refinement`) still pass.
  - Full safe suite under the network guard: **600 tests, 599 pass, 1 fail**. The failure is the pre-existing title test, failing since the baseline. No network was blocked.
- **Build:**
  - TypeScript passes. Production CSS is unchanged (`c7aac038…`), and no V12 identifiers are in `dist`.
  - Main JS: 517.62 kB (new hash: the App slot wiring).
  - `DocumentsTab` chunk: 31.69 → 32.55 kB, from the inert controller branches, which run only when the DEV slot passes `renderV12`.
- **Touch and text audit** (coarse pointer; documents and images at 320, 375 and 768 px): **0** controls under 44 px, minimum text **12 px**, no horizontal overflow.
- **Contrast** (computed colours; light and dark): every text pair ≥ 4.5:1. The lowest is 4.67, a disabled button, which WCAG exempts anyway.
- **Screenshots:** `build/v12-validation/library5/` (20 images):
  - desktop light and dark: documents, images (grid and list), uploading document and image, empty documents and images, list error, loading, delete error, English, guest;
  - tablet 768 (cards);
  - mobile 375 light and dark: documents, images with selection, Kazakh, error.

## Limitations

1. No previews, because the server exposes none. Tiles show proportions and size only.
2. Processing status is not polled (legacy behaviour); use Refresh list or reload.
3. Documents have no paging, and there is no filtering or search in either module, as in the existing app.
4. The legacy upload-error defect described above is fixed (separate commit).
5. The fixture's file names follow the URL `lang` parameter, while the UI language follows the stored preference.
