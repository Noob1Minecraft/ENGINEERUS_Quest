# Engineerus Quest V12 — Phase 5 inventory: Documents & Images (before redesign)

This was a read-only audit, written before any Phase 5 UI work. It records what exists; nothing here is new.

## Route and state owners

- **Route.** Sidebar "Документы и изображения", tab id `documents`. `App.tsx` lazily loads `DocumentsTab`.
- **`DocumentsTab`** (`src/components/DocumentsTab.tsx`) owns all **document** state: the list, `loading`, `uploading`, `error`, `listFailed`, `notice`, `pendingDelete`, `deleting`.
  - It also renders the guest screen.
  - It embeds `ImagesPanel` below the documents.
- **`ImagesPanel`** (`src/components/ImagesPanel.tsx`) owns all **image** state: the list, `selected` (ids), `cursor`, `loading`, `loadingMore`, `uploading`, `error`, `listFailed`, `notice`, `pendingDelete`, `deleting`.
- **`LibraryDeleteDialog`** is a shared confirmation dialog:
  - `role=dialog`, `aria-modal`, labelled and described;
  - focus starts on Cancel and is trapped with Tab;
  - Escape cancels unless a delete is running;
  - focus returns to the previously focused element.
- **Props from App:**
  - `authenticated`, `lang`, `onRequireAuth` (opens the auth dialog);
  - `onUseWithTutor(document)`: sets the Tutor document context, selects TUTOR AI and opens the Tutor;
  - `onUseImagesWithTutor(images)`: **replaces** the Tutor image context with the selection, selects TUTOR AI and opens the Tutor.

## API contracts (client: `src/documents/documentApi.ts`, `src/images/imageApi.ts`)

| Call | Endpoint | Notes |
|---|---|---|
| `listDocuments()` | `GET /api/documents` → `{ documents }` | Not paged. |
| `uploadDocument(file)` | `POST /api/documents` (multipart `file`) → `{ document }` | Server: 10 MB, 20 documents per user (`document_quota_exceeded`). |
| `deleteDocument(id)` | `DELETE /api/documents/:id` | |
| `listImages(cursor?)` | `GET /api/images[?cursor]` → `{ items, next_cursor }` | Paged. |
| `uploadImage(file)` | `POST /api/images` (multipart `file`) → `{ image }` | Server: 8 MiB, 24 MP, 30 images per user (`image_quota_exceeded`). |
| `deleteImage(id)` | `DELETE /api/images/:id` | |

- `GET /api/documents/:id` and `GET /api/images/:id` exist on the server but return **metadata only**. There is **no file-content, thumbnail or preview endpoint**.
- All calls go through `apiFetch`, which uses the Supabase session bearer token.

**Document fields:** `original_filename`, `file_type` (pdf/docx/txt/markdown), `mime_type`, `size_bytes`, `status` (uploaded/processing/ready/failed), `page_count`, `issue` (ocr_required/processing_failed), `created_at`, `processed_at`.

**Image fields:** `original_filename`, `mime_type` (jpeg/png/webp), `size_bytes`, `width`, `height`, `status` (processing/ready/failed), `issue`, `created_at`, `processed_at`.

## Actions and behaviour

| Area | Documents | Images |
|---|---|---|
| Upload | Button → hidden input `accept=".pdf,.docx,.txt,.md,.markdown"` | Button → hidden input `accept="image/jpeg,image/png,image/webp"` |
| Validation (client) | `validateDocumentSelection`: extension, 10 MB | `validateImageSelection`: MIME type, 8 MiB |
| Server errors mapped | quota, too large, unsupported, OCR/processing failure, generic | quota, too large, pixel/dimension limit, malformed, generic |
| After upload | Item prepended, success notice; on error the list reloads | Item prepended, success notice |
| Status | Ready / Processing / Uploaded / Failed (OCR → "Нужен текстовый PDF") plus a parse-error line | Ready / Processing / Failed |
| List | Table: name (+pages), type, size, date, status, actions | Tiles with an icon (no preview), status, name, W×H · size, date |
| Paging | None (max 20) | "Показать ещё" with the cursor |
| Filtering / search | None | None |
| Use with Tutor | "Добавить в AI Tutor", enabled only when `ready` | Select up to **3** ready images (toggle, `aria-pressed`), then "Добавить в AI Tutor" sends the selection; a 4th shows `maxSelected` |
| Delete | Confirmation dialog, then removal and a notice; failure keeps the item and shows an error | Same; also removes the image from the selection |
| Errors | `role=alert`; Retry only when the list failed | Same |
| Loading | Spinner and text | Spinner and text; separate `loadingMore` |
| Counter | — | `n / 30` |
| Guest | Lock screen and Sign in; images are not rendered | — |
| Notes | Privacy line; safety line (verify answers against the source) | Privacy line; safety line (visual analysis does not certify) |

There is no automatic refresh or polling of processing status. Status changes appear on the next list load: page reload, Retry, or after an upload error.

## Tutor attachments

The Tutor's own picker (V12 `AttachmentPickerV12`, legacy `AiAttachmentPicker`) uses the same list and upload APIs and shows only `ready` items. A document or image uploaded or deleted in the library is therefore what the picker shows next time it opens.

## Phase 5 approach

- Same as Phase 4: each state owner gets an optional `renderV12` render prop that receives a typed controller **after all hooks**.
- The legacy JSX stays byte-identical and remains the production path.
- The V12 view is mounted only through the DEV-only chrome slot.
