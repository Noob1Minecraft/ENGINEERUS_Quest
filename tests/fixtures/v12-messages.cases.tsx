// Test cases for tests/v12-messages.test.ts (Phase 7).
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { JSDOM } from 'jsdom';
import type { ChatController } from '../../src/components/chatController';
import type { DirectConversation, DirectMessage } from '../../src/directChat/directChatApi';
import type { Language } from '../../src/types';
import { DirectChatTab } from '../../src/components/DirectChatTab';
import { dayLabel, groupByDay, listStamp, MessagesV12 } from '../../src/design/v12/chat/MessagesV12';
import { CHAT_COPY } from '../../src/design/v12/chat/chatCopy';

const read = (file: string) => readFileSync(path.resolve(file), 'utf8').replace(/\r\n/g, '\n');
const sha = (text: string) => createHash('sha256').update(text).digest('hex');
const noop = () => undefined;
const ME = 'me';
const dom = (element: React.ReactElement) => new JSDOM(renderToStaticMarkup(element)).window.document;
const person = (id: string, name: string) => ({ id, username: id, display_name: name, avatar_url: null });
const conversation = (id: string, name: string, unread = 0, last?: Partial<DirectMessage>): DirectConversation => ({
  id, other_user: person(`p-${id}`, name), created_from_project_id: 'pr1', created_at: '2026-12-01T09:00:00.000Z', updated_at: '2026-12-01T09:00:00.000Z', unread_count: unread,
  last_message: last ? { id: `l-${id}`, conversation_id: id, sender_id: last.sender_id ?? `p-${id}`, content: last.content ?? 'Hi', created_at: last.created_at ?? '2026-12-01T09:00:00.000Z' } : null,
});
const message = (id: string, sender: string, content: string, at: string, edited = false): DirectMessage => ({ id, conversation_id: 'c1', sender_id: sender, client_message_id: `cm-${id}`, content, created_at: at, edited_at: edited ? at : null });

/** The real controller of DirectChatTab (legacy copy and handlers), captured during a static render. */
function base(lang: Language, authenticated = true): ChatController {
  let captured: ChatController | undefined;
  renderToStaticMarkup(<DirectChatTab authenticated={authenticated} currentUserId={ME} lang={lang} onRequireAuth={noop} renderV12={c => { captured = c; return null; }} />);
  return captured!;
}

/* ----------------------------------------------------- legacy preservation */

test('legacy DirectChatTab JSX is byte-identical and renderV12 runs after every hook', () => {
  const source = read('src/components/DirectChatTab.tsx');
  const legacy = source.slice(source.indexOf('  if (!authenticated) return <section className="eq-collab-guest"><MessageCircle'));
  assert.equal(sha(legacy), '3a8cde7c086ee2e6892902ab279e03c15c50f1627a2705ea5300b5fb0dfd4d24');
  const branch = source.indexOf('  if (renderV12) {');
  for (const hook of ['useState(', 'useEffect(', 'useCallback(', 'useMemo(', 'useRef(', 'useDialogFocus(']) assert.ok(source.lastIndexOf(hook) < branch, `${hook} before renderV12`);
  // Without renderV12 the production path is unchanged (guest screen of the legacy component).
  const guest = dom(<DirectChatTab authenticated={false} currentUserId={null} lang="ru" onRequireAuth={noop} />);
  assert.ok(guest.querySelector('section.eq-collab-guest'));
  assert.equal(guest.querySelector('.v12-chat'), null);
});

test('App wires V12 Messages only through the DEV chrome slot and keeps every entry point', () => {
  const app = read('src/App.tsx');
  assert.match(app, /const MessagesPage = v11Chrome\?\.Messages;/);
  assert.match(app, /\{\.\.\.\(MessagesPage \? \{ renderV12: \(controller: ChatController\) => <MessagesPage controller=\{controller\} \/> \} : \{\}\)\}/);
  assert.match(app, /initialConversationId=\{selectedDirectConversation\}/, 'Projects / Recruitment / Requests entry still selects the conversation');
  assert.ok((app.match(/setSelectedDirectConversation\(conversationId\); setActiveTab\('messages'\)/g) ?? []).length >= 1, 'project entry points still open Messages');
  const chrome = read('src/design/v12/app/ApplicationChromeV12.tsx');
  assert.match(chrome, /Messages: MessagesV12,/);
});

/* --------------------------------------------------------------- states */

test('guest state offers sign-in through the original onRequireAuth', async () => {
  let asked = 0;
  const c = { ...base('ru', false), requireAuth: () => { asked += 1; } };
  const doc = dom(<MessagesV12 controller={c} />);
  assert.match(doc.body.textContent ?? '', new RegExp(CHAT_COPY.ru.guestTitle));
  assert.equal(doc.querySelector('.v12-chat__layout'), null, 'no inbox or composer for guests');
  assert.equal(doc.querySelector('.v12-chat__guest button')?.textContent, c.copy.signInAction);
  const view = await mount(<MessagesV12 controller={c} />, async () => json({}));
  try {
    await act(async () => (view.doc.querySelector('.v12-chat__guest button') as HTMLButtonElement).click());
    assert.equal(asked, 1);
  } finally { await view.cleanup(); }
});

test('loading, empty and error states use the legacy copy', () => {
  const c = base('en');
  const loading = dom(<MessagesV12 controller={{ ...c, loading: true }} />);
  assert.equal(loading.querySelector('.v12-chat__skeleton')?.getAttribute('role'), 'status');
  assert.equal(loading.querySelector('.v12-chat__skeleton')?.getAttribute('aria-label'), c.copy.loading);
  const empty = dom(<MessagesV12 controller={c} />);
  assert.match(empty.querySelector('.v12-chat__empty')?.textContent ?? '', new RegExp(c.copy.empty));
  assert.equal(empty.querySelector('.v12-chat__empty button')?.textContent, c.copy.start);
  assert.match(empty.querySelector('.v12-chat__placeholder')?.textContent ?? '', new RegExp(c.copy.choose));
  const error = dom(<MessagesV12 controller={{ ...c, error: c.copy.error }} />);
  assert.equal(error.querySelector('.v12-chat__error')?.textContent, c.copy.error);
  assert.ok(error.querySelector('.v12-chat__error[role="alert"], .v12-chat__error [role="alert"]') || error.querySelector('[role="alert"]'));
});

test('inbox and transcript show only data the API returns (unread, own preview, day groups, edited)', () => {
  const c = base('en');
  const conversations = [conversation('c1', 'Aigerim', 2, { content: 'See the dataset' }), conversation('c2', 'Arman', 0, { sender_id: ME, content: 'Thanks' }), conversation('c3', 'Dana')];
  const messages = [message('m1', 'p-c1', 'Hello', '2026-11-30T09:00:00.000Z'), message('m2', ME, 'Hi', '2026-12-01T09:00:00.000Z', true), message('m3', ME, 'Second', '2026-12-01T09:01:00.000Z')];
  const doc = dom(<MessagesV12 controller={{ ...c, conversations, selectedId: 'c1', selected: conversations[0], messages, draft: '' }} />);
  const rows = [...doc.querySelectorAll('.v12-chat__row')];
  assert.equal(rows.length, 3);
  assert.equal(rows[0].getAttribute('aria-current'), 'true');
  assert.equal(rows[0].querySelector('.v12-chat__badge')?.getAttribute('aria-label'), CHAT_COPY.en.unreadBadge(2));
  assert.equal(rows[1].querySelector('.v12-chat__row-preview')?.textContent, 'You: Thanks');
  assert.equal(rows[2].querySelector('.v12-chat__row-preview')?.textContent, c.copy.choose, 'no last message: legacy fallback');
  assert.equal(doc.querySelector('.v12-chat__unread-total')?.textContent, CHAT_COPY.en.unreadTotal(2));
  assert.equal(doc.querySelectorAll('.v12-chat__day').length, 2);
  assert.equal(doc.querySelectorAll('.v12-chat__msg--mine').length, 2);
  assert.equal(doc.querySelectorAll('.v12-chat__msg--theirs').length, 1);
  assert.equal(doc.querySelectorAll('.v12-chat__msg--continued').length, 1);
  assert.match(doc.querySelectorAll('.v12-chat__meta')[1].textContent ?? '', /edited/);
  assert.equal(doc.querySelector('.v12-chat__transcript')?.getAttribute('role'), 'log');
  const input = doc.querySelector('#v12-chat-input') as HTMLInputElement;
  assert.equal(input.getAttribute('maxlength'), '4000', 'same limit as the legacy input');
  assert.equal(doc.querySelector(`label[for="v12-chat-input"]`)?.textContent, c.copy.placeholder);
  assert.equal(doc.querySelector('.v12-chat__send')?.hasAttribute('disabled'), true, 'empty draft cannot be sent');
  assert.equal(doc.querySelector('.v12-chat__back')?.textContent, c.copy.back, 'accessible return to the inbox');
  // No unsupported features are presented.
  const text = doc.body.textContent ?? '';
  for (const word of [/load older/i, /typing/i, /attach/i, /delivered|seen|read receipt/i]) assert.doesNotMatch(text, word);
  // Blocking is a real backend capability (phase 2): offered for the open conversation.
  assert.ok([...doc.querySelectorAll('.v12-chat__block')].some(button => button.textContent === CHAT_COPY.en.block));
});

test('date helpers: today shows time, other days the date; day labels Today/Yesterday', () => {
  const now = new Date('2026-12-17T12:00:00');
  assert.match(listStamp(new Date('2026-12-17T09:05:00').toISOString(), 'en', now), /09:05/);
  assert.match(listStamp(new Date('2026-12-02T09:05:00').toISOString(), 'kk', now), /^2 жел\.$/);
  assert.equal(dayLabel(new Date('2026-12-16T09:00:00').toISOString(), 'ru', CHAT_COPY.ru, now), 'Вчера');
  assert.equal(dayLabel(new Date('2026-12-17T01:00:00').toISOString(), 'kk', CHAT_COPY.kk, now), 'Бүгін');
  assert.equal(groupByDay([]).length, 0);
});

/* ------------------------------------------------ interactive (real owner) */

async function mount(element: React.ReactElement, stub: (url: string, init?: RequestInit) => Promise<Response>) {
  const window = new JSDOM('<html><body><div id="root"></div></body></html>', { url: 'http://localhost/' }).window;
  const saved = new Map<string, PropertyDescriptor | undefined>();
  const globals: Record<string, unknown> = { window, document: window.document, HTMLElement: window.HTMLElement, Node: window.Node, IS_REACT_ACT_ENVIRONMENT: true, fetch: (url: string, init?: RequestInit) => stub(String(url), init) };
  for (const [key, value] of Object.entries(globals)) { saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key)); Object.defineProperty(globalThis, key, { configurable: true, writable: true, value }); }
  Object.assign(window.HTMLElement.prototype, { attachEvent() {}, detachEvent() {} });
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
  return { doc: window.document, window, settle, cleanup };
}
const json = (payload: unknown, status = 200) => new Response(JSON.stringify(payload), { status, headers: { 'Content-Type': 'application/json' } });
type Call = { method: string; url: string; body?: unknown };
const record = (calls: Call[], url: string, init?: RequestInit) => { const method = init?.method ?? 'GET'; calls.push({ method, url, body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined }); return method; };

function chatServer(calls: Call[], options: { failSend?: boolean } = {}) {
  const conversations = [conversation('c1', 'Aigerim', 1, { content: 'Hello' }), conversation('c2', 'Arman', 0, { content: 'Ok' })];
  const store: Record<string, DirectMessage[]> = {
    c1: [message('m1', 'p-c1', 'Hello', '2026-12-01T09:00:00.000Z')],
    c2: [{ ...message('m2', 'p-c2', 'Ok', '2026-12-01T10:00:00.000Z'), conversation_id: 'c2' }],
  };
  return async (url: string, init?: RequestInit) => {
    const method = record(calls, url, init);
    if (url.startsWith('/api/direct-conversations?')) return json({ conversations, next_cursor: null });
    let m = url.match(/^\/api\/direct-conversations\/([^/]+)\/messages/);
    if (m && method === 'GET') return json({ messages: store[m[1]] ?? [], next_cursor: null });
    if (m && method === 'POST') {
      if (options.failSend) return json({ error: { code: 'x', message: 'x' } }, 500);
      const body = JSON.parse(String(init?.body));
      const created = { ...message(`n${calls.length}`, ME, body.content, '2026-12-01T11:00:00.000Z'), conversation_id: m[1], client_message_id: body.client_message_id };
      (store[m[1]] ??= []).push(created);
      return json({ message: created });
    }
    if ((m = url.match(/^\/api\/direct-conversations\/([^/]+)\/read$/))) return json({ read_at: '2026-12-01T11:00:00.000Z' });
    if (url === '/api/direct-chat/eligible-contacts') return json({ contacts: [{ profile: person('p-s', 'Saule'), project_id: 'pr9', project_title: 'Pump twin', role_title: 'Analyst', relationship_kind: 'member' }] });
    if (url === '/api/direct-conversations' && method === 'POST') { conversations.unshift(conversation('c9', 'Saule')); return json({ conversation_id: 'c9' }); }
    return json({}, 404);
  };
}

test('V12 selection, reading and sending go through DirectChatTab (same requests as legacy)', async () => {
  const calls: Call[] = [];
  let latest: ChatController | null = null;
  const view = await mount(<DirectChatTab authenticated currentUserId={ME} lang="en" onRequireAuth={noop} renderV12={c => { latest = c; return <MessagesV12 controller={c} />; }} />, chatServer(calls));
  try {
    assert.equal(view.doc.querySelectorAll('.v12-chat__row').length, 2);
    assert.equal(latest!.selectedId, 'c1', 'legacy default: first conversation is selected');
    assert.ok(calls.some(call => call.method === 'POST' && call.url === '/api/direct-conversations/c1/read'), 'opening marks read');
    await act(async () => (view.doc.querySelectorAll('.v12-chat__row')[1] as HTMLButtonElement).click());
    await view.settle();
    assert.equal(view.doc.querySelector('.v12-chat')?.getAttribute('data-view'), 'thread');
    assert.equal(view.doc.querySelector('#v12-chat-thread-title')?.textContent, 'Arman');
    assert.ok(calls.some(call => call.method === 'GET' && call.url.startsWith('/api/direct-conversations/c2/messages?limit=50')));
    assert.ok(calls.some(call => call.method === 'POST' && call.url === '/api/direct-conversations/c2/read'));
    await act(async () => latest!.setDraft('  Drawing sent  '));
    await act(async () => (view.doc.querySelector('.v12-chat__send') as HTMLButtonElement).click());
    await view.settle();
    const post = calls.find(call => call.method === 'POST' && call.url === '/api/direct-conversations/c2/messages');
    assert.equal((post?.body as { content: string }).content, 'Drawing sent', 'trimmed, as legacy');
    assert.match((post?.body as { client_message_id: string }).client_message_id, /^[0-9a-f-]{36}$/);
    assert.equal(latest!.draft, '', 'draft cleared after success');
    assert.equal([...view.doc.querySelectorAll('.v12-chat__msg p')].pop()?.textContent, 'Drawing sent');
    // Back to the inbox keeps the owner's selection (no polling re-open) and returns focus to the row.
    await act(async () => (view.doc.querySelector('.v12-chat__back') as HTMLButtonElement).click());
    await view.settle();
    assert.equal(view.doc.querySelector('.v12-chat')?.getAttribute('data-view'), 'inbox');
    assert.equal(latest!.selectedId, 'c2');
    assert.equal(view.doc.activeElement?.getAttribute('aria-current'), 'true');
  } finally { await view.cleanup(); }
});

test('failed send keeps the draft and shows the legacy error', async () => {
  const calls: Call[] = [];
  let latest: ChatController | null = null;
  const view = await mount(<DirectChatTab authenticated currentUserId={ME} lang="ru" onRequireAuth={noop} renderV12={c => { latest = c; return <MessagesV12 controller={c} />; }} />, chatServer(calls, { failSend: true }));
  try {
    await act(async () => latest!.setDraft('Текст'));
    await act(async () => (view.doc.querySelector('.v12-chat__send') as HTMLButtonElement).click());
    await view.settle();
    assert.equal(latest!.draft, 'Текст');
    assert.equal(view.doc.querySelector('.v12-chat__error')?.textContent, latest!.copy.error);
  } finally { await view.cleanup(); }
});

test('start conversation uses the eligible contacts and the original create request', async () => {
  const calls: Call[] = [];
  let latest: ChatController | null = null;
  const view = await mount(<DirectChatTab authenticated currentUserId={ME} lang="en" onRequireAuth={noop} renderV12={c => { latest = c; return <MessagesV12 controller={c} />; }} />, chatServer(calls));
  try {
    await act(async () => (view.doc.querySelector('.v12-chat__head button') as HTMLButtonElement).click());
    await view.settle();
    const candidate = view.doc.querySelector('.v12-chat__candidate') as HTMLButtonElement;
    assert.match(candidate.textContent ?? '', /Saule.*Pump twin · Analyst/);
    await act(async () => candidate.click());
    await view.settle();
    const post = calls.find(call => call.method === 'POST' && call.url === '/api/direct-conversations');
    assert.deepEqual(post?.body, { target_profile_id: 'p-s', project_id: 'pr9' });
    assert.equal(latest!.selectedId, 'c9');
    assert.equal(latest!.startOpen, false);
  } finally { await view.cleanup(); }
});

test('an entry from Projects (initialConversationId) opens that conversation', async () => {
  const calls: Call[] = [];
  const view = await mount(<DirectChatTab authenticated currentUserId={ME} lang="kk" initialConversationId="c2" onRequireAuth={noop} renderV12={c => <MessagesV12 controller={c} />} />, chatServer(calls));
  try {
    assert.equal(view.doc.querySelector('.v12-chat')?.getAttribute('data-view'), 'thread');
    assert.equal(view.doc.querySelector('#v12-chat-thread-title')?.textContent, 'Arman');
    assert.equal(view.doc.querySelector('.v12-chat__row[aria-current="true"] .v12-chat__row-name')?.textContent, 'Arman');
  } finally { await view.cleanup(); }
});

/* ---------------------------------------------------------------- copy, CSS */

test('RU/KK/EN copy parity, production CSS exclusions, localhost-only fixture', () => {
  const keys = Object.keys(CHAT_COPY.en).sort();
  for (const lang of ['ru', 'kk'] as Language[]) assert.deepEqual(Object.keys(CHAT_COPY[lang]).sort(), keys);
  const css = read('src/index.css');
  for (const file of ['../tests/v12-messages.test.ts', '../tests/fixtures/v12-messages.cases.tsx', '../docs/design/v12-messages-inventory.md', '../docs/design/v12-phase7.md', './components/chatController.ts']) assert.ok(css.includes(`@source not "${file}";`), file);
  const fixtures = read('src/design/v12/app/v12Fixtures.ts');
  assert.match(fixtures.slice(fixtures.indexOf('export function installChatFixture')), /if \(!import\.meta\.env\.DEV \|\| !\['localhost', '127\.0\.0\.1', '\[::1\]'\]\.includes\(location\.hostname\)\) throw/);
  const chatCss = read('src/design/v12/chat/chat.css');
  assert.doesNotMatch(chatCss.replace(/\/\*[\s\S]*?\*\//g, ''), /#[0-9a-f]{3,8}\b|rgba?\(/i, 'tokens only');
});
