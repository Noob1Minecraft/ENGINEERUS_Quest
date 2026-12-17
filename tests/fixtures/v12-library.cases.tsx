// Test cases for tests/v12-library.test.ts (Phase 5: Documents & Images).
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { JSDOM } from 'jsdom';
import type { DocumentsController, ImagesController } from '../../src/components/libraryController';
import type { AiDocument } from '../../src/documents/documentApi';
import type { AiImage } from '../../src/images/imageApi';
import type { Language } from '../../src/types';
import { documentStatus, formatSize, imageStatus, ImagesV12, LibraryV12, MAX_DOCUMENTS, MAX_IMAGES, shapeBox } from '../../src/design/v12/library/LibraryV12';
import { LIBRARY_COPY } from '../../src/design/v12/library/libraryCopy';
import { Dialog } from '../../src/design/v12/ui';

const read = (file: string) => readFileSync(path.resolve(file), 'utf8').replace(/\r\n/g, '\n');
const noop = () => undefined;
const sha = (text: string) => createHash('sha256').update(text).digest('hex');

// The legacy components' own copy objects (exposed through the controllers).
const docsCopyFor = async (lang: Language) => { let copy: DocumentsController['copy'] | undefined; const { DocumentsTab } = await import('../../src/components/DocumentsTab'); renderToStaticMarkup(<DocumentsTab authenticated={false} lang={lang} onRequireAuth={noop} onUseWithTutor={noop} onUseImagesWithTutor={noop} renderV12={c => { copy = c.copy; return null; }} />); return copy!; };
const imagesCopyFor = async (lang: Language) => { let copy: ImagesController['copy'] | undefined; const { ImagesPanel } = await import('../../src/components/ImagesPanel'); renderToStaticMarkup(<ImagesPanel lang={lang} onUseWithTutor={noop} renderV12={c => { copy = c.copy; return null; }} />); return copy!; };

const doc = (id: string, status: AiDocument['status'], extra: Partial<AiDocument> = {}): AiDocument => ({ id, original_filename: `${id}.pdf`, file_type: 'pdf', mime_type: 'application/pdf', size_bytes: 2_480_000, status, page_count: 12, issue: null, created_at: '2026-12-15T09:00:00.000Z', processed_at: null, ...extra });
const img = (id: string, status: AiImage['status'], width = 1600, height = 900): AiImage => ({ id, original_filename: `${id}.png`, mime_type: 'image/png', size_bytes: 160_000, width, height, status, issue: null, created_at: '2026-12-15T09:00:00.000Z', processed_at: null });

async function docsController(overrides: Partial<DocumentsController> = {}): Promise<DocumentsController> {
  return {
    lang: 'en', copy: await docsCopyFor('en'), authenticated: true, requireAuth: noop, accept: '.pdf,.docx,.txt,.md,.markdown',
    documents: [doc('ready-doc', 'ready'), doc('busy-doc', 'processing', { page_count: null }), doc('ocr-doc', 'failed', { issue: 'ocr_required' })],
    loading: false, uploading: false, error: null, listFailed: false, notice: null, reload: noop, upload: noop, useWithTutor: noop,
    pendingDelete: null, deleting: false, requestDelete: noop, cancelDelete: noop, confirmDelete: noop, ...overrides,
  };
}
async function imagesController(overrides: Partial<ImagesController> = {}): Promise<ImagesController> {
  const images = [img('beam', 'ready'), img('moment', 'ready', 900, 1400), img('rig', 'processing'), img('broken', 'failed')];
  return {
    lang: 'en', copy: await imagesCopyFor('en'), accept: 'image/jpeg,image/png,image/webp',
    images, selected: ['beam'], selectedImages: [images[0]], toggle: noop, useSelectedWithTutor: noop, hasMore: true, loadMore: noop,
    loading: false, loadingMore: false, uploading: false, error: null, listFailed: false, notice: null, reload: noop, upload: noop,
    pendingDelete: null, deleting: false, requestDelete: noop, cancelDelete: noop, confirmDelete: noop, ...overrides,
  };
}
const dom = (element: React.ReactElement) => new JSDOM(renderToStaticMarkup(element)).window.document;

/* ----------------------------------------------------------- preserved */

test('legacy DocumentsTab and ImagesPanel JSX are byte-identical to Phase 4C', () => {
  const docs = read('src/components/DocumentsTab.tsx');
  const images = read('src/components/ImagesPanel.tsx');
  assert.equal(sha(docs.slice(docs.indexOf('  if (!authenticated) return <section className="eq-library-guest">'))), 'd4e0419fba657cef49f24ecb264e739c66fa2f7edde76cdda1e9e03445c4cc8c');
  assert.equal(sha(images.slice(images.indexOf('  return <section aria-labelledby="images-heading"'))), '156352d6b5bba1f771c5b840a04997dc9042fdc2344c60dd8a9a1aa816d0de34');
  assert.ok(docs.indexOf('if (renderV12)') < docs.indexOf('if (!authenticated) return <section'), 'V12 branch runs after all hooks');
});

test('controllers map to the existing handlers and limits only', () => {
  const docs = read('src/components/DocumentsTab.tsx');
  for (const call of ['reload: () => { void load(); }', 'upload: (file) => { void onFile(file); }', 'useWithTutor: onUseWithTutor', 'requestDelete: setPendingDelete', 'confirmDelete: () => { void confirmDelete(); }', "accept: '.pdf,.docx,.txt,.md,.markdown'"]) assert.ok(docs.includes(call), call);
  assert.ok(docs.includes('accept=".pdf,.docx,.txt,.md,.markdown"'), 'same accept list as the legacy input');
  const images = read('src/components/ImagesPanel.tsx');
  for (const call of ['useSelectedWithTutor: () => onUseWithTutor(selectedImages)', 'hasMore: Boolean(cursor)', 'loadMore: () => { void loadMore(); }', 'toggle,', "accept: 'image/jpeg,image/png,image/webp'"]) assert.ok(images.includes(call), call);
  assert.equal(MAX_DOCUMENTS, 20);
  assert.equal(MAX_IMAGES, 30);
  assert.match(read('server/routes/documents.ts'), /20-document beta limit/);
  assert.match(read('server/routes/images.ts'), /30-image beta limit/);
});

test('App mounts the V12 library only through the DEV-only chrome slots', () => {
  const app = read('src/App.tsx');
  assert.match(app, /const LibraryPage = v11Chrome\?\.Library;/);
  assert.match(app, /\.\.\.\(LibraryPage && LibraryImagesView \? \{/);
  assert.match(app, /!\(LibraryPage && activeTab === 'documents'\)/, 'profile stats strip only hidden for the V12 page');
  const chrome = read('src/design/v12/app/ApplicationChromeV12.tsx');
  assert.match(chrome, /Library: LibraryV12,/);
  assert.match(chrome, /LibraryImages: ImagesV12,/);
});

test('status mapping matches the legacy components', async () => {
  const d = await docsCopyFor('ru');
  assert.deepEqual(documentStatus(doc('a', 'uploaded'), d), { kind: 'processing', label: d.uploaded });
  assert.deepEqual(documentStatus(doc('a', 'processing'), d), { kind: 'processing', label: d.processing });
  assert.deepEqual(documentStatus(doc('a', 'failed', { issue: 'ocr_required' }), d), { kind: 'failed', label: d.ocr });
  assert.deepEqual(documentStatus(doc('a', 'failed', { issue: 'processing_failed' }), d), { kind: 'failed', label: d.failed });
  const i = await imagesCopyFor('kk');
  assert.deepEqual(imageStatus(img('a', 'processing'), i), { kind: 'processing', label: i.processing });
  assert.deepEqual(imageStatus(img('a', 'ready'), i), { kind: 'ready', label: i.ready });
});

test('helpers: sizes and honest proportion boxes (no preview)', () => {
  assert.equal(formatSize(9_400, 'en'), '9 KB');
  assert.equal(formatSize(2_480_000, 'ru'), '2,4 МБ');
  assert.deepEqual(shapeBox(1600, 900), { width: '100%', height: '75.0%' });
  assert.deepEqual(shapeBox(900, 1400), { width: '48.2%', height: '100%' });
  assert.deepEqual(shapeBox(1024, 768), { width: '100%', height: '100.0%' });
  assert.deepEqual(shapeBox(10_000, 100), { width: '100%', height: '18.0%' }, 'extreme ratios stay visible');
  const v12 = read('src/design/v12/library/LibraryV12.tsx');
  assert.doesNotMatch(v12, /<img\b|createObjectURL|\/api\/images\/[^'"]*\/(?:content|preview|thumb)/, 'no invented preview source');
});

/* ------------------------------------------------------------- documents */

test('documents: table semantics, statuses, Tutor action only for ready files, processing note', async () => {
  const d = dom(<LibraryV12 controller={await docsController()} images={<p id="images-slot">images</p>} />);
  assert.ok(d.querySelector('table caption'));
  assert.deepEqual([...d.querySelectorAll('thead th')].slice(0, 5).map(th => th.getAttribute('scope')), ['col', 'col', 'col', 'col', 'col']);
  const rows = [...d.querySelectorAll('tbody tr')];
  assert.equal(rows.length, 3);
  const attach = rows.map(row => row.querySelector('.v12-doc__actions .v12-button') as HTMLButtonElement);
  assert.deepEqual(attach.map(button => button.hasAttribute('disabled')), [false, true, true]);
  assert.ok(attach[1].getAttribute('aria-describedby'), 'disabled action explains why');
  assert.match(rows[2].textContent ?? '', /no text layer/);
  assert.match(d.querySelector('.v12-files__summary')?.textContent ?? '', /ready: 1 · processing: 1 · failed: 1/);
  assert.ok([...d.querySelectorAll('.v12-files__processing button')].some(button => button.textContent === LIBRARY_COPY.en.refresh));
  assert.equal(d.querySelector('#v12-files-panel-images')?.hasAttribute('hidden'), true, 'images stay mounted but hidden');
  assert.ok(d.querySelector('#images-slot'));
  assert.equal(d.querySelector('[role="tablist"]')?.getAttribute('aria-label'), LIBRARY_COPY.en.sections);
});

test('documents: loading, empty, error+Retry, guest and in-dialog delete error', async () => {
  const loading = dom(<LibraryV12 controller={await docsController({ loading: true, documents: [] })} images={null} />);
  assert.ok(loading.querySelector('.v12-files__skeleton[role="status"]'));
  const copy = await docsCopyFor('en');
  const empty = dom(<LibraryV12 controller={await docsController({ documents: [] })} images={null} />);
  assert.equal(empty.querySelector('.v12-files__empty h3')?.textContent, copy.emptyTitle);
  const failed = dom(<LibraryV12 controller={await docsController({ documents: [], error: copy.loadError, listFailed: true })} images={null} />);
  assert.ok([...failed.querySelectorAll('[role="alert"] button')].some(button => button.textContent === copy.retry));
  assert.equal(failed.querySelector('.v12-files__empty'), null, 'no empty state on a failed list');
  const guest = dom(<LibraryV12 controller={await docsController({ authenticated: false })} images={null} />);
  assert.ok([...guest.querySelectorAll('button')].some(button => button.textContent === copy.signIn));
  assert.equal(guest.querySelector('table'), null);
  const deleting = dom(<LibraryV12 controller={await docsController({ pendingDelete: doc('ready-doc', 'ready'), error: copy.deleteError })} images={null} />);
  assert.equal(deleting.querySelector('dialog .v12-files__delete-error')?.textContent, copy.deleteError);
  assert.ok(deleting.querySelector('dialog [data-autofocus]')?.textContent === copy.cancel, 'Cancel takes initial focus');
});

/* ---------------------------------------------------------------- images */

test('images: tiles, unavailable images not selectable, selection bar, paging and honest preview note', async () => {
  const d = dom(<ImagesV12 controller={await imagesController()} />);
  const tiles = [...d.querySelectorAll('.v12-image')];
  assert.equal(tiles.length, 4);
  const buttons = tiles.map(tile => tile.querySelector('.v12-image__select') as HTMLButtonElement);
  assert.deepEqual(buttons.map(button => button.getAttribute('aria-pressed')), ['true', 'false', 'false', 'false']);
  assert.deepEqual(buttons.map(button => button.hasAttribute('disabled')), [false, false, true, true]);
  assert.match(buttons[2].getAttribute('aria-label') ?? '', /rig\.png: Processing/);
  assert.equal(d.querySelector('.v12-select-bar__text')?.textContent, LIBRARY_COPY.en.selectedOf(1));
  assert.ok(d.querySelector('.v12-select-bar .v12-button'), 'Add to AI Tutor appears with a selection');
  const copy = await imagesCopyFor('en');
  assert.ok([...d.querySelectorAll('.v12-files__more button')].some(button => button.textContent === copy.more));
  assert.equal(d.querySelector('.v12-files__preview-note')?.textContent, LIBRARY_COPY.en.previewNote);
  assert.match((tiles[1].querySelector('.v12-image__shape') as HTMLElement).getAttribute('style') ?? '', /width:\s*48\.2%/);
  assert.equal(d.querySelector('.v12-image__frame img'), null);
});

test('images: empty state and failed list, no selection bar action without a selection', async () => {
  const copy = await imagesCopyFor('en');
  const empty = dom(<ImagesV12 controller={await imagesController({ images: [], selected: [], selectedImages: [], hasMore: false })} />);
  assert.equal(empty.querySelector('.v12-files__empty h3')?.textContent, copy.emptyTitle);
  assert.equal(empty.querySelector('.v12-select-bar .v12-button'), null);
  assert.equal(empty.querySelector('.v12-select-bar__text')?.textContent, LIBRARY_COPY.en.selectHint);
  const failed = dom(<ImagesV12 controller={await imagesController({ images: [], error: copy.loadError, listFailed: true, hasMore: false })} />);
  assert.ok([...failed.querySelectorAll('[role="alert"] button')].some(button => button.textContent === copy.retry));
});

/* ------------------------------------------------------------ language */

test('RU, KK and EN: V12 copy keys match and legacy copy renders in each language', async () => {
  const keys = Object.keys(LIBRARY_COPY.en).sort();
  for (const lang of ['ru', 'kk'] as Language[]) assert.deepEqual(Object.keys(LIBRARY_COPY[lang]).sort(), keys);
  for (const lang of ['ru', 'kk', 'en'] as Language[]) {
    const copy = await docsCopyFor(lang);
    const d = dom(<LibraryV12 controller={{ ...(await docsController()), lang, copy }} images={null} />);
    assert.equal(d.querySelector('h1')?.textContent, copy.title);
    assert.equal(d.querySelector('#v12-files-tab-images')?.textContent, LIBRARY_COPY[lang].imagesTab);
  }
});

/* ---------------------------------------------- dialog focus (shared fix) */

test('V12 Dialog gives initial focus to a [data-autofocus] control', async () => {
  const window = new JSDOM('<html><body><div id="root"></div><button id="opener">open</button></body></html>', { url: 'http://localhost/' }).window;
  const saved = new Map<string, PropertyDescriptor | undefined>();
  for (const [key, value] of Object.entries({ window, document: window.document, HTMLElement: window.HTMLElement, IS_REACT_ACT_ENVIRONMENT: true })) { saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key)); Object.defineProperty(globalThis, key, { configurable: true, writable: true, value }); }
  window.HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
  window.HTMLDialogElement.prototype.close = function () { this.removeAttribute('open'); };
  const root = createRoot(window.document.getElementById('root')!);
  try {
    const view = (open: boolean) => <Dialog open={open} onClose={noop} title="Delete?" closeLabel="Close" footer={<><button data-autofocus>Cancel</button><button>Delete</button></>} />;
    await act(async () => root.render(view(false)));
    window.document.getElementById('opener')!.focus();
    await act(async () => root.render(view(true)));
    assert.equal(window.document.activeElement?.textContent, 'Cancel');
  } finally {
    await act(async () => root.unmount());
    window.close();
    for (const [key, descriptor] of saved) { if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete (globalThis as Record<string, unknown>)[key]; }
  }
});

test('library fixture is localhost DEV only and uses the real error codes', () => {
  const fixtures = read('src/design/v12/app/v12Fixtures.ts');
  const body = fixtures.slice(fixtures.indexOf('export function installLibraryFixture'));
  assert.match(body, /if \(!import\.meta\.env\.DEV \|\| !\['localhost', '127\.0\.0\.1', '\[::1\]'\]\.includes\(location\.hostname\)\) throw/);
  for (const code of ['document_quota_exceeded', 'image_quota_exceeded', 'image_dimensions_too_large', 'processing_failed', 'invalid_image']) assert.ok(body.includes(code), code);
  const css = read('src/index.css');
  for (const file of ['../tests/v12-library.test.ts', '../tests/fixtures/v12-library.cases.tsx', '../docs/design/v12-library-inventory.md', '../docs/design/v12-phase5.md', './components/libraryController.ts']) assert.ok(css.includes(`@source not "${file}";`), file);
});

test('V12 dialogs centre themselves even under the app-wide margin reset', () => {
  const css = read('src/design/v12/components.css');
  const base = css.slice(css.indexOf('.v12-dialog {'), css.indexOf('}', css.indexOf('.v12-dialog {')));
  assert.match(base, /margin: auto;/);
  assert.match(css, /\.v12-dialog--sheet \{[^}]*margin: 0 0 0 auto;/, 'sheet variant keeps its own placement');
});
