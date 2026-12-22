// Regression: a server-rejected document upload must stay visible after the list refresh that follows it.
// Mounts the real DocumentsTab (legacy production UI and its V12 render path) in jsdom; fetch is a local stub.
import assert from 'node:assert/strict';
import test from 'node:test';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { JSDOM } from 'jsdom';
import { DocumentsTab } from '../src/components/DocumentsTab';
import type { DocumentsController } from '../src/components/libraryController';

type Call = { method: string; url: string };
const json = (payload: unknown, status = 200) => new Response(JSON.stringify(payload), { status, headers: { 'Content-Type': 'application/json' } });
const ready = (id: string, name: string) => ({ id, original_filename: name, file_type: 'pdf', mime_type: 'application/pdf', size_bytes: 1000, status: 'ready', page_count: 1, issue: null, created_at: '2026-12-15T09:00:00.000Z', processed_at: '2026-12-15T09:00:00.000Z' });

/** Server stub: list (optionally failing), upload rejected by code or accepted. */
function server(calls: Call[], options: { uploadError?: { status: number; code: string }; listFailsAfterFirst?: boolean } = {}) {
  let listCount = 0;
  return async (url: string, init?: RequestInit) => {
    const method = (init?.method ?? 'GET').toUpperCase();
    // The legacy page also mounts ImagesPanel: an empty image library, not counted below.
    if (url.includes('/api/images')) return json({ items: [], next_cursor: null });
    calls.push({ method, url });
    if (url.endsWith('/api/documents') && method === 'GET') {
      listCount += 1;
      if (options.listFailsAfterFirst && listCount > 1) return json({ error: { code: 'unavailable', message: 'down' } }, 503);
      return json({ documents: [ready('d1', 'lecture.pdf')] });
    }
    if (url.endsWith('/api/documents') && method === 'POST') {
      if (options.uploadError) return json({ error: { code: options.uploadError.code, message: 'rejected' } }, options.uploadError.status);
      return json({ document: ready('d2', (init!.body as FormData).get('file') instanceof File ? ((init!.body as FormData).get('file') as File).name : 'x.pdf') });
    }
    return json({ error: { code: 'unexpected', message: url } }, 501);
  };
}

async function mount(element: React.ReactElement, fetchStub: (url: string, init?: RequestInit) => Promise<Response>) {
  const dom = new JSDOM('<html><body><div id="root"></div></body></html>', { url: 'http://localhost/' });
  const saved = new Map<string, PropertyDescriptor | undefined>();
  const globals: Record<string, unknown> = {
    window: dom.window, document: dom.window.document, HTMLElement: dom.window.HTMLElement, Node: dom.window.Node, IS_REACT_ACT_ENVIRONMENT: true,
    fetch: (url: string, init?: RequestInit) => fetchStub(String(url), init),
  };
  for (const [key, value] of Object.entries(globals)) { saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key)); Object.defineProperty(globalThis, key, { configurable: true, writable: true, value }); }
  Object.assign(dom.window.HTMLElement.prototype, { attachEvent() {}, detachEvent() {} });
  const root = createRoot(dom.window.document.getElementById('root')!);
  await act(async () => root.render(element));
  const settle = async () => { for (let i = 0; i < 4; i++) await act(async () => { await new Promise(resolve => setTimeout(resolve, 0)); }); };
  await settle();
  const choose = async (name: string) => {
    const input = dom.window.document.querySelector<HTMLInputElement>('input[type="file"]')!;
    Object.defineProperty(input, 'files', { configurable: true, value: [new dom.window.File(['%PDF'], name, { type: 'application/pdf' })] });
    await act(async () => input.dispatchEvent(new dom.window.Event('change', { bubbles: true })));
    await settle();
  };
  const cleanup = async () => {
    await act(async () => root.unmount());
    dom.window.close();
    for (const [key, descriptor] of saved) { if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete (globalThis as Record<string, unknown>)[key]; }
  };
  return { doc: dom.window.document, settle, choose, cleanup };
}

const noop = () => undefined;
const QUOTA_EN = 'You have reached the 20-document library limit.';

test('legacy Documents: a rejected upload stays visible after the list refresh', async () => {
  const calls: Call[] = [];
  const view = await mount(React.createElement(DocumentsTab, { authenticated: true, lang: 'en', onRequireAuth: noop, onUseWithTutor: noop, onUseImagesWithTutor: noop }), server(calls, { uploadError: { status: 409, code: 'document_quota_exceeded' } }));
  try {
    await view.choose('report.pdf');
    assert.deepEqual(calls.map(call => call.method), ['GET', 'POST', 'GET'], 'upload rejected, then the existing list refresh ran');
    const alert = view.doc.querySelector('[role="alert"]');
    assert.ok(alert, 'error alert is rendered');
    assert.match(alert!.textContent ?? '', new RegExp(QUOTA_EN));
    assert.equal(view.doc.body.textContent?.includes('lecture.pdf'), true, 'refreshed list is shown');
    assert.equal(view.doc.querySelector('[role="status"]')?.textContent?.includes('Document added'), undefined, 'no success notice');
  } finally { await view.cleanup(); }
});

test('legacy Documents: a later successful upload replaces the error with the success notice', async () => {
  const calls: Call[] = [];
  let reject = true;
  const base = server(calls, { uploadError: { status: 409, code: 'document_quota_exceeded' } });
  const accept = server(calls);
  const view = await mount(React.createElement(DocumentsTab, { authenticated: true, lang: 'en', onRequireAuth: noop, onUseWithTutor: noop, onUseImagesWithTutor: noop }), (url, init) => (reject ? base : accept)(url, init));
  try {
    await view.choose('report.pdf');
    assert.match(view.doc.querySelector('[role="alert"]')?.textContent ?? '', new RegExp(QUOTA_EN));
    reject = false;
    await view.choose('second.pdf');
    assert.equal(view.doc.querySelector('[role="alert"]'), null, 'error cleared by the successful operation');
    assert.match(view.doc.querySelector('[role="status"]')?.textContent ?? '', /Document added to your private library/);
  } finally { await view.cleanup(); }
});

test('legacy Documents: if the refresh itself fails, the list error and Retry take over', async () => {
  const calls: Call[] = [];
  const view = await mount(React.createElement(DocumentsTab, { authenticated: true, lang: 'en', onRequireAuth: noop, onUseWithTutor: noop, onUseImagesWithTutor: noop }), server(calls, { uploadError: { status: 422, code: 'processing_failed' }, listFailsAfterFirst: true }));
  try {
    await view.choose('scan.pdf');
    const alert = view.doc.querySelector('[role="alert"]');
    assert.match(alert?.textContent ?? '', /Documents could not be loaded/);
    assert.ok([...(alert?.querySelectorAll('button') ?? [])].some(button => /Retry/.test(button.textContent ?? '')), 'Retry offered for the failed list');
  } finally { await view.cleanup(); }
});

test('V12 Documents path: the controller keeps the upload error after the refresh', async () => {
  const calls: Call[] = [];
  let latest: DocumentsController | null = null;
  const view = await mount(React.createElement(DocumentsTab, {
    authenticated: true, lang: 'ru', onRequireAuth: noop, onUseWithTutor: noop, onUseImagesWithTutor: noop,
    renderV12: (controller: DocumentsController) => { latest = controller; return React.createElement('input', { type: 'file', onChange: (event: React.ChangeEvent<HTMLInputElement>) => controller.upload(event.target.files?.[0]) }); },
  }), server(calls, { uploadError: { status: 409, code: 'document_quota_exceeded' } }));
  try {
    await view.choose('report.pdf');
    assert.deepEqual(calls.map(call => call.method), ['GET', 'POST', 'GET']);
    assert.equal(latest!.error, 'Достигнут лимит: в библиотеке может быть до 20 документов.');
    assert.equal(latest!.listFailed, false);
    assert.equal(latest!.loading, false);
    assert.equal(latest!.documents.length, 1);
  } finally { await view.cleanup(); }
});
