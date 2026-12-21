// Messages block state restored from GET /api/direct-chat/blocks (Phase 4.1).
// Local jsdom + a stubbed server whose block table survives remounts (a page reload). Real accounts,
// the real backend and RLS are NOT exercised here.
import assert from 'node:assert/strict';
import test from 'node:test';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { JSDOM } from 'jsdom';
import type { ChatController } from '../../src/components/chatController';
import type { DirectConversation } from '../../src/directChat/directChatApi';
import { DirectChatTab } from '../../src/components/DirectChatTab';
import { MessagesV12 } from '../../src/design/v12/chat/MessagesV12';
import { CHAT_COPY } from '../../src/design/v12/chat/chatCopy';

const noop = () => undefined;
const t = CHAT_COPY.en;
const PEER = 'p-c1';
type Call = { method: string; url: string };
const json = (payload: unknown, status = 200) => new Response(status === 204 ? null : JSON.stringify(payload), { status, headers: { 'Content-Type': 'application/json' } });
const conversation: DirectConversation = {
  id: 'c1', other_user: { id: PEER, username: 'aigerim', display_name: 'Aigerim', avatar_url: null }, created_from_project_id: 'pr1',
  created_at: '2026-12-01T09:00:00.000Z', updated_at: '2026-12-01T09:00:00.000Z', unread_count: 0, last_message: null,
};

/** One "database" shared by every mount: blocks persist across reloads like the real table. */
function server(options: { listStatus?: number; listDelay?: () => Promise<void>; initial?: string[] } = {}) {
  const blocked = new Set<string>(options.initial ?? []);
  const calls: Call[] = [];
  const handler = async (url: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET';
    calls.push({ method, url });
    if (url === '/api/direct-chat/blocks' && method === 'GET') {
      const snapshot = [...blocked];
      if (options.listDelay) await options.listDelay();
      if (options.listStatus && options.listStatus !== 200) return json({ error: { code: 'persistence_unavailable', message: 'Unavailable.' } }, options.listStatus);
      return json({ blocks: snapshot.map(profile_id => ({ profile_id, created_at: '2026-12-21T09:00:00.000Z' })) });
    }
    if (url.startsWith('/api/direct-conversations?')) return json({ conversations: [conversation], next_cursor: null });
    let m = url.match(/^\/api\/direct-conversations\/([^/]+)\/messages/);
    if (m && method === 'GET') return json({ messages: [], next_cursor: null });
    if (m && method === 'POST') {
      if (blocked.has(PEER)) return json({ error: { code: 'direct_chat_blocked', message: 'Direct messaging is not allowed for this account relationship.' } }, 403);
      const body = JSON.parse(String(init?.body));
      return json({ message: { id: `m${calls.length}`, conversation_id: 'c1', sender_id: 'me', client_message_id: body.client_message_id, content: body.content, created_at: '2026-12-01T11:00:00.000Z', edited_at: null } });
    }
    if (url.match(/^\/api\/direct-conversations\/([^/]+)\/read$/)) return json({ read_at: '2026-12-01T11:00:00.000Z' });
    if ((m = url.match(/^\/api\/direct-chat\/blocks\/([^/]+)$/))) { if (method === 'POST') blocked.add(m[1]); else blocked.delete(m[1]); return json(null, 204); }
    return json({}, 404);
  };
  return { blocked, calls, handler, lists: () => calls.filter(c => c.url === '/api/direct-chat/blocks').length };
}

async function mount(element: React.ReactElement, stub: (url: string, init?: RequestInit) => Promise<Response>) {
  const window = new JSDOM('<html><body><div id="root"></div></body></html>', { url: 'http://localhost/' }).window;
  const saved = new Map<string, PropertyDescriptor | undefined>();
  const globals: Record<string, unknown> = { window, document: window.document, HTMLElement: window.HTMLElement, Node: window.Node, KeyboardEvent: window.KeyboardEvent, IS_REACT_ACT_ENVIRONMENT: true, fetch: (url: string, init?: RequestInit) => stub(String(url), init) };
  for (const [key, value] of Object.entries(globals)) { saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key)); Object.defineProperty(globalThis, key, { configurable: true, writable: true, value }); }
  Object.assign(window, { requestAnimationFrame: (cb: FrameRequestCallback) => window.setTimeout(() => cb(0), 0), cancelAnimationFrame: (id: number) => window.clearTimeout(id) });
  Object.assign(window.HTMLDialogElement.prototype, { showModal(this: HTMLDialogElement) { this.setAttribute('open', ''); }, close(this: HTMLDialogElement) { this.removeAttribute('open'); } });
  const root = createRoot(window.document.getElementById('root')!);
  await act(async () => root.render(element));
  const settle = async () => { for (let i = 0; i < 6; i++) await act(async () => { await new Promise(resolve => setTimeout(resolve, 0)); }); };
  await settle();
  const cleanup = async () => {
    await act(async () => root.unmount());
    window.close();
    for (const [key, descriptor] of saved) { if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete (globalThis as Record<string, unknown>)[key]; }
  };
  const click = async (el: Element | null | undefined) => { assert.ok(el, 'element exists'); await act(async () => (el as HTMLElement).click()); };
  const button = (scope: ParentNode, text: string) => [...scope.querySelectorAll('button')].find(b => b.textContent?.trim() === text) as HTMLButtonElement | undefined;
  return { doc: window.document, settle, cleanup, click, button };
}

function v12(onController: (c: ChatController) => void, props: Partial<React.ComponentProps<typeof DirectChatTab>> = {}) {
  return <DirectChatTab authenticated currentUserId="me" lang="en" onRequireAuth={noop} renderV12={c => { onController(c); return <MessagesV12 controller={c} />; }} {...props} />;
}
const composerDisabled = (doc: Document) => (doc.getElementById('v12-chat-input') as HTMLInputElement).disabled;

test('blocks: a block made before a reload is restored on the next load, without sending anything', async () => {
  const db = server();
  let latest: ChatController | null = null;
  const first = await mount(v12(c => { latest = c; }), db.handler);
  try {
    await first.click(first.doc.querySelector('.v12-chat__block'));
    await first.click(first.button(first.doc.querySelector('dialog[open]')!, t.blockConfirm));
    await first.settle();
    assert.equal(latest!.blockedByMe, true);
  } finally { await first.cleanup(); }
  assert.deepEqual([...db.blocked], [PEER]);

  latest = null;
  const reloaded = await mount(v12(c => { latest = c; }), db.handler);
  try {
    assert.equal(db.lists(), 2, 'one list request per load');
    assert.equal(latest!.blockedByMe, true, 'restored after reload');
    assert.ok(reloaded.doc.body.textContent?.includes(t.blockedByMe('Aigerim')));
    assert.ok(composerDisabled(reloaded.doc), 'composer disabled after reload');
    assert.equal(reloaded.doc.querySelector('.v12-chat__block'), null, 'no second block offered');
    assert.equal(db.calls.filter(c => c.method === 'POST' && c.url.includes('/messages')).length, 0, 'state known without a failed send');
  } finally { await reloaded.cleanup(); }
});

test('blocks: unblock is synchronised with the server and stays unblocked after reload', async () => {
  const db = server({ initial: [PEER] });
  let latest: ChatController | null = null;
  const view = await mount(v12(c => { latest = c; }), db.handler);
  try {
    assert.equal(latest!.blockedByMe, true);
    await view.click(view.button(view.doc, t.unblock));
    await view.settle();
    assert.equal(latest!.blockedByMe, false);
    assert.equal(composerDisabled(view.doc), false);
  } finally { await view.cleanup(); }
  assert.deepEqual([...db.blocked], []);
  const again = await mount(v12(c => { latest = c; }), db.handler);
  try { assert.equal(latest!.blockedByMe, false); assert.equal(composerDisabled(again.doc), false); }
  finally { await again.cleanup(); }
});

test('blocks: empty list, and blocks of other people, leave this conversation open', async () => {
  for (const initial of [[], ['p-someone-else']]) {
    const db = server({ initial });
    let latest: ChatController | null = null;
    const view = await mount(v12(c => { latest = c; }), db.handler);
    try {
      assert.equal(db.lists(), 1);
      assert.equal(latest!.blockedByMe, false, JSON.stringify(initial));
      assert.equal(composerDisabled(view.doc), false);
      assert.ok(view.doc.querySelector('.v12-chat__block'), 'block still offered');
    } finally { await view.cleanup(); }
  }
});

test('blocks: a failed list request shows no error and server enforcement still explains a refused send', async () => {
  const db = server({ listStatus: 503, initial: [PEER] });
  let latest: ChatController | null = null;
  const view = await mount(v12(c => { latest = c; }), db.handler);
  try {
    assert.equal(latest!.blockedByMe, false, 'unknown state is not shown as blocked');
    assert.equal(latest!.error, '', 'no error banner for the background list');
    await act(async () => latest!.setDraft('hello'));
    await view.click(view.doc.querySelector('.v12-chat__send'));
    await view.settle();
    assert.equal(latest!.deliveryBlocked, true, 'the server refusal is still shown');
    assert.ok(view.doc.body.textContent?.includes(t.deliveryBlocked));
  } finally { await view.cleanup(); }
});

test('blocks: a block confirmed while the list is loading is not overwritten by the older list', async () => {
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  const db = server({ listDelay: () => gate });
  let latest: ChatController | null = null;
  const view = await mount(v12(c => { latest = c; }), db.handler);
  try {
    await view.click(view.doc.querySelector('.v12-chat__block'));
    await view.click(view.button(view.doc.querySelector('dialog[open]')!, t.blockConfirm));
    await view.settle();
    assert.equal(latest!.blockedByMe, true);
    await act(async () => { release(); });
    await view.settle();
    assert.equal(latest!.blockedByMe, true, 'stale empty list ignored');
  } finally { await view.cleanup(); }
});

test('blocks: no list request for guests or the legacy Messages UI (legacy behaviour unchanged)', async () => {
  const guest = server();
  const guestView = await mount(v12(noop, { authenticated: false, currentUserId: null }), guest.handler);
  try { assert.equal(guest.lists(), 0); } finally { await guestView.cleanup(); }
  const legacy = server();
  const legacyView = await mount(<DirectChatTab authenticated currentUserId="me" lang="en" onRequireAuth={noop} />, legacy.handler);
  try { assert.equal(legacy.lists(), 0); } finally { await legacyView.cleanup(); }
});
