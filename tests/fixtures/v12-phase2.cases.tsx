// Test cases for tests/v12-phase2.test.ts (V12 integration phase 2: functional fixes).
// Local jsdom + stubbed fetch only. Real accounts and the real backend are NOT exercised here.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import React, { act, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { JSDOM } from 'jsdom';
import type { RecruitmentController, RequestsController } from '../../src/components/collabController';
import type { ChatController } from '../../src/components/chatController';
import type { DirectConversation, DirectMessage } from '../../src/directChat/directChatApi';
import type { Language, MyProject, ProjectApplication, ProjectInvitation, ProjectRole, ProjectSummary } from '../../src/types';
import { ProjectRecruitmentPanel } from '../../src/components/ProjectRecruitmentPanel';
import { DirectChatTab } from '../../src/components/DirectChatTab';
import { RecruitmentV12, RequestsV12 } from '../../src/design/v12/collab/ProjectsV12';
import { COLLAB_COPY } from '../../src/design/v12/collab/collabCopy';
import { MessagesV12 } from '../../src/design/v12/chat/MessagesV12';
import { CHAT_COPY } from '../../src/design/v12/chat/chatCopy';
import { ADMIN_COPY } from '../../src/design/v12/admin/adminCopy';
import { TUTOR_COPY } from '../../src/design/v12/tutor/tutorCopy';
import { LIBRARY_COPY } from '../../src/design/v12/library/libraryCopy';
import { ConfirmScope, useConfirm } from '../../src/design/v12/ui';
import { useDialogFocus } from '../../src/hooks/useDialogFocus';

const read = (file: string) => readFileSync(path.resolve(file), 'utf8').replace(/\r\n/g, '\n');
const noop = () => undefined;
const LANGS: Language[] = ['ru', 'kk', 'en'];
const tax = (id: string) => ({ id, slug: id, label_ru: `ru-${id}`, label_kk: `kk-${id}`, label_en: `en-${id}` });
const owner = { id: 'me', username: 'me', display_name: 'Me', avatar_url: null };
const other = { id: 'o1', username: 'aigerim', display_name: 'Aigerim', avatar_url: null };
const summary = (id: string, status: ProjectSummary['status'], o = other): ProjectSummary => ({ id, title: `Project ${id}`, description: `Brief ${id}`, primary_discipline: tax('d1'), status, owner: o, created_at: '2026-12-10T09:00:00.000Z', updated_at: '2026-12-10T09:00:00.000Z' });
const mine = (id: string, status: ProjectSummary['status']): MyProject => ({ ...summary(id, status, owner), owner_id: 'me', primary_discipline_id: 'd1', visibility: 'authenticated' });
const role = (id: string, status: ProjectRole['status'], filled = 0, total = 2): ProjectRole => ({ id, project_id: 'p1', title: `Role ${id}`, description: '', discipline_id: 'd1', discipline: tax('d1'), positions_total: total, positions_filled: filled, positions_available: total - filled, status, skills: [{ skill: tax('s1'), requirement: 'required', weight: 50 }], created_at: '', updated_at: '' });
const application = (id: string, status: ProjectApplication['status'], roleId = 'r1'): ProjectApplication => ({ id, project_id: 'p1', role_id: roleId, applicant_id: 'a1', applicant: other, role: { id: roleId, project_id: 'p1', title: `Role ${roleId}`, status: 'open', project: { id: 'p1', owner_id: 'o1', title: 'Project p1', status: 'open' } }, note: 'note', status, created_at: '', updated_at: '', decided_at: null });
const invitation = (id: string, status: ProjectInvitation['status'], expires: string): ProjectInvitation => ({ id, project_id: 'p1', role_id: 'r1', invitee_id: 'me', inviter_id: 'o1', invitee: owner, inviter: other, role: application('x', 'pending').role, note: '', status, expires_at: expires, created_at: '', updated_at: '', decided_at: null });

async function mount(element: React.ReactElement, stub: (url: string, init?: RequestInit) => Promise<Response> = async () => new Response('{}', { status: 404 })) {
  const window = new JSDOM('<html><body><div id="root"></div></body></html>', { url: 'http://localhost/' }).window;
  const saved = new Map<string, PropertyDescriptor | undefined>();
  const globals: Record<string, unknown> = { window, document: window.document, HTMLElement: window.HTMLElement, Node: window.Node, KeyboardEvent: window.KeyboardEvent, IS_REACT_ACT_ENVIRONMENT: true, fetch: (url: string, init?: RequestInit) => stub(String(url), init) };
  for (const [key, value] of Object.entries(globals)) { saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key)); Object.defineProperty(globalThis, key, { configurable: true, writable: true, value }); }
  Object.assign(window.HTMLElement.prototype, { attachEvent() {}, detachEvent() {} });
  Object.assign(window, { requestAnimationFrame: (cb: FrameRequestCallback) => window.setTimeout(() => cb(0), 0), cancelAnimationFrame: (id: number) => window.clearTimeout(id), confirm: () => { throw new Error('native confirm must not be used by V12'); } });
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
  const dialog = () => window.document.querySelector('dialog[open]');
  const button = (scope: ParentNode, text: string) => [...scope.querySelectorAll('button')].find(b => b.textContent?.trim() === text) as HTMLButtonElement | undefined;
  return { doc: window.document, window, settle, cleanup, click, dialog, button };
}

/* ------------------------------------------------------------ confirmation */

function Asker({ onConfirm }: { onConfirm: () => void }) {
  const ask = useConfirm();
  return <button type="button" id="ask" onClick={() => ask({ title: 'Delete it?', body: 'Gone for good.', confirmLabel: 'Delete', dismissLabel: 'Keep', closeLabel: 'Close', onConfirm })}>open</button>;
}

test('confirmation: Keep is focused; Keep, Escape and close never act; confirm acts once even on a double click', async () => {
  let runs = 0;
  const view = await mount(<ConfirmScope><Asker onConfirm={() => { runs += 1; }} /></ConfirmScope>);
  try {
    await view.click(view.doc.getElementById('ask'));
    assert.ok(view.dialog(), 'dialog opens');
    assert.match(view.dialog()!.textContent ?? '', /Delete it\?.*Gone for good\./s);
    assert.equal(view.doc.activeElement?.textContent, 'Keep', 'the safe choice has focus');
    await view.click(view.button(view.dialog()!, 'Keep'));
    assert.equal(view.dialog(), null); assert.equal(runs, 0);
    await view.click(view.doc.getElementById('ask'));
    await act(async () => { view.dialog()!.dispatchEvent(new view.window.Event('cancel', { cancelable: true })); });
    assert.equal(view.dialog(), null, 'Escape (dialog cancel) closes'); assert.equal(runs, 0);
    await view.click(view.doc.getElementById('ask'));
    const confirm = view.button(view.dialog()!, 'Delete')!;
    await act(async () => { confirm.click(); confirm.click(); });
    assert.equal(runs, 1, 'one action per confirmation');
    assert.equal(view.dialog(), null);
  } finally { await view.cleanup(); }
});

test('confirmation outside a scope fails loudly instead of acting without asking', () => {
  assert.throws(() => renderToStaticMarkup(<Asker onConfirm={noop} />), /ConfirmScope/);
});

/* -------------------------------------------------------- collab actions */

function recruitment(lang: Language, spies: Record<string, unknown[]>, extra: Partial<RecruitmentController> = {}): RecruitmentController {
  let captured: RecruitmentController | undefined;
  renderToStaticMarkup(<ProjectRecruitmentPanel project={summary('p1', 'open')} owner taxonomies={{ disciplines: [tax('d1')], skills: [tax('s1')], tools: [], interests: [] }} lang={lang} renderV12={c => { captured = c; return null; }} />);
  const spy = (name: string) => (arg: unknown) => { (spies[name] ??= []).push(arg); };
  return {
    ...captured!, owner: true, loading: false, roles: [role('r1', 'open')], applicationsForRole: () => [application('a1', 'pending')],
    invitations: [{ ...invitation('i1', 'pending', '2099-01-01T00:00:00.000Z'), invitee: other }],
    closeRole: spy('closeRole'), rejectApplication: spy('rejectApplication'), cancelInvitation: spy('cancelInvitation'), acceptApplication: spy('acceptApplication'),
    ...extra,
  };
}

for (const lang of LANGS) {
  test(`recruitment (${lang}): close role, reject application and cancel invitation ask first and act once`, async () => {
    const spies: Record<string, unknown[]> = {};
    const c = recruitment(lang, spies);
    const t = COLLAB_COPY[lang].confirm;
    const view = await mount(<RecruitmentV12 controller={c} />);
    try {
      const cases: Array<[string, string, string, string]> = [
        [c.copy.close, t.closeRoleTitle, t.closeRoleAction, 'closeRole'],
        [c.copy.reject, t.rejectApplicationTitle, t.rejectApplicationAction, 'rejectApplication'],
        [t.cancelInvitationAction, t.cancelInvitationTitle, t.cancelInvitationAction, 'cancelInvitation'],
      ];
      for (const [trigger, title, action, spy] of cases) {
        await view.click(view.button(view.doc, trigger));
        assert.match(view.dialog()?.textContent ?? '', new RegExp(title.replace(/[?.]/g, '\\$&')), `${spy} dialog title`);
        assert.equal(spies[spy]?.length ?? 0, 0, `${spy}: nothing sent before confirmation`);
        await view.click(view.button(view.dialog()!, t.keep));
        assert.equal(spies[spy]?.length ?? 0, 0, `${spy}: keep sends nothing`);
        await view.click(view.button(view.doc, trigger));
        const confirm = view.button(view.dialog()!, action)!;
        await act(async () => { confirm.click(); confirm.click(); });
        assert.equal(spies[spy]?.length, 1, `${spy}: exactly once`);
      }
      // Accepting is not destructive: no confirmation.
      await view.click(view.button(view.doc, c.copy.accept));
      assert.equal(spies.acceptApplication?.length, 1);
      assert.equal(view.dialog(), null);
    } finally { await view.cleanup(); }
  });
}

test('my requests: withdraw and decline ask first; buttons lock while a request is in flight; notices are localized', async () => {
  const spies: Record<string, unknown[]> = {};
  const base = recruitment('kk', spies);
  const spy = (name: string) => (arg: unknown) => { (spies[name] ??= []).push(arg); };
  const controller = (extra: Partial<RequestsController> = {}): RequestsController => ({
    lang: 'kk', copy: base.copy, applications: [application('a1', 'pending')], invitations: [invitation('i1', 'pending', '2099-01-01T00:00:00.000Z')],
    loading: false, error: '', busyId: null, notice: '', withdraw: spy('withdraw'), acceptInvitation: spy('acceptInvitation'), rejectInvitation: spy('rejectInvitation'), openConversation: noop, ...extra,
  });
  const t = COLLAB_COPY.kk.confirm;
  const view = await mount(<RequestsV12 controller={controller()} />);
  try {
    await view.click(view.button(view.doc, base.copy.withdraw));
    assert.match(view.dialog()?.textContent ?? '', /Project p1/);
    assert.equal(spies.withdraw?.length ?? 0, 0);
    await view.click(view.button(view.dialog()!, t.withdrawAction));
    assert.equal(spies.withdraw?.length, 1);
    await view.click(view.button(view.doc, base.copy.reject));
    await view.click(view.button(view.dialog()!, t.declineAction));
    assert.equal(spies.rejectInvitation?.length, 1);
  } finally { await view.cleanup(); }
  const busy = new JSDOM(renderToStaticMarkup(<RequestsV12 controller={controller({ busyId: 'a1', notice: 'Application withdrawn.' })} />)).window.document;
  for (const b of [...busy.querySelectorAll('.v12-request__actions button')]) assert.ok(b.hasAttribute('disabled'), `locked: ${b.textContent}`);
  assert.ok(busy.body.textContent?.includes(COLLAB_COPY.kk.noticeMap['Application withdrawn.']));
});

test('every destructive control in V12 collab, admin and the Tutor goes through a confirmation', () => {
  const projects = read('src/design/v12/collab/ProjectsV12.tsx');
  assert.match(projects, /onClick=\{\(\) => confirm\(\{ title: t\.confirm\.archiveTitle[\s\S]*?onConfirm: c\.archive \}\)\}/);
  for (const handler of ['c.closeRole(role)', 'c.rejectApplication(application)', 'c.cancelInvitation(invitation)', 'c.withdraw(application)', 'c.rejectInvitation(invitation)']) {
    assert.ok(projects.includes(`onConfirm: () => ${handler}`), handler);
    assert.ok(!new RegExp(`onClick=\\{\\(\\) => ${handler.replace(/[().]/g, '\\$&')}\\}`).test(projects), `${handler} is not one click`);
  }
  const admin = read('src/design/v12/admin/AdminV12.tsx');
  assert.match(admin, /onClick=\{\(\) => \{ confirmHandled\.current = false; setPendingGrant\(\{ id: user\.user_id, name \}\); \}\}/);
  assert.match(admin, /if \(confirmHandled\.current\) return; confirmHandled\.current = true; const target = pendingGrant;/, 'grant confirms once');
  assert.match(admin, /if \(confirmHandled\.current\) return; confirmHandled\.current = true; const target = pendingRevoke;/, 'revoke confirms once');
  assert.doesNotMatch(admin, /onClick=\{\(\) => c\.promote\(/);
  const tutor = read('src/design/v12/tutor/TutorV12.tsx');
  assert.match(tutor, /onDelete=\{setPendingDelete\}/);
  assert.match(tutor, /title=\{t\.deleteNoteTitle\}/);
  for (const lang of LANGS) {
    for (const [key, value] of Object.entries(COLLAB_COPY[lang].confirm)) {
      const text = typeof value === 'function' ? (value as (s: string) => string)('X') : value;
      assert.ok(text.trim(), `${lang}.confirm.${key}`);
    }
    assert.ok(ADMIN_COPY[lang].grantTitle && ADMIN_COPY[lang].grantBody('X').includes('X'), `${lang} admin grant copy`);
    assert.ok(TUTOR_COPY[lang].deleteNoteTitle && TUTOR_COPY[lang].deleteNoteBody, `${lang} tutor delete copy`);
  }
});

/* ------------------------------------------------------------------ chat */

const person = (id: string, name: string) => ({ id, username: id, display_name: name, avatar_url: null });
const conversation = (id: string, name: string): DirectConversation => ({ id, other_user: person(`p-${id}`, name), created_from_project_id: 'pr1', created_at: '2026-12-01T09:00:00.000Z', updated_at: '2026-12-01T09:00:00.000Z', unread_count: 0, last_message: null });
type Call = { method: string; url: string };
const json = (payload: unknown, status = 200) => new Response(status === 204 ? null : JSON.stringify(payload), { status, headers: { 'Content-Type': 'application/json' } });

function chatServer(calls: Call[]) {
  const blocked = new Set<string>();
  const conversations = [conversation('c1', 'Aigerim')];
  return async (url: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET';
    calls.push({ method, url });
    if (url.startsWith('/api/direct-conversations?')) return json({ conversations, next_cursor: null });
    let m = url.match(/^\/api\/direct-conversations\/([^/]+)\/messages/);
    if (m && method === 'GET') return json({ messages: [] as DirectMessage[], next_cursor: null });
    if (m && method === 'POST') {
      const body = JSON.parse(String(init?.body));
      if (blocked.has('p-c1') || body.content === 'blocked') return json({ error: { code: 'direct_chat_blocked', message: 'Direct messaging is not allowed for this account relationship.' } }, 403);
      return json({ message: { id: `m${calls.length}`, conversation_id: 'c1', sender_id: 'me', client_message_id: body.client_message_id, content: body.content, created_at: '2026-12-01T11:00:00.000Z', edited_at: null } });
    }
    if ((m = url.match(/^\/api\/direct-conversations\/([^/]+)\/read$/))) return json({ read_at: '2026-12-01T11:00:00.000Z' });
    if ((m = url.match(/^\/api\/direct-chat\/blocks\/([^/]+)$/))) { if (method === 'POST') blocked.add(m[1]); else blocked.delete(m[1]); return json(null, 204); }
    return json({}, 404);
  };
}

test('messages: blocking uses the real endpoint after confirmation, disables sending, and can be undone', async () => {
  const calls: Call[] = [];
  let latest: ChatController | null = null;
  const t = CHAT_COPY.en;
  const view = await mount(<DirectChatTab authenticated currentUserId="me" lang="en" onRequireAuth={noop} renderV12={c => { latest = c; return <MessagesV12 controller={c} />; }} />, chatServer(calls));
  try {
    const blocks = () => calls.filter(call => call.url.startsWith('/api/direct-chat/blocks/'));
    await view.click(view.doc.querySelector('.v12-chat__block'));
    assert.match(view.dialog()?.textContent ?? '', /Block Aigerim\?/);
    await view.click(view.button(view.dialog()!, t.keep));
    assert.equal(blocks().length, 0, 'keep sends nothing');
    await view.click(view.doc.querySelector('.v12-chat__block'));
    const confirm = view.button(view.dialog()!, t.blockConfirm)!;
    await act(async () => { confirm.click(); confirm.click(); });
    await view.settle();
    assert.deepEqual(blocks(), [{ method: 'POST', url: '/api/direct-chat/blocks/p-c1' }], 'one POST to the real block endpoint');
    assert.equal(latest!.blockedByMe, true);
    assert.ok(view.doc.body.textContent?.includes(t.blockedByMe('Aigerim')));
    assert.ok((view.doc.getElementById('v12-chat-input') as HTMLInputElement).disabled, 'composer disabled');
    assert.equal(view.doc.querySelector('.v12-chat__block'), null, 'no second block offered');
    await view.click(view.button(view.doc, t.unblock));
    await view.settle();
    assert.deepEqual(blocks().at(-1), { method: 'DELETE', url: '/api/direct-chat/blocks/p-c1' });
    assert.equal(latest!.blockedByMe, false);
    assert.equal((view.doc.getElementById('v12-chat-input') as HTMLInputElement).disabled, false);
    // A block by the other person: the server refuses with direct_chat_blocked; sending is disabled with an explanation.
    await act(async () => latest!.setDraft('blocked'));
    await view.click(view.doc.querySelector('.v12-chat__send'));
    await view.settle();
    assert.equal(latest!.deliveryBlocked, true);
    assert.ok(view.doc.body.textContent?.includes(t.deliveryBlocked));
    assert.ok((view.doc.querySelector('.v12-chat__send') as HTMLButtonElement).disabled);
  } finally { await view.cleanup(); }
});

test('messages: block copy exists in RU/KK/EN and names the person', () => {
  for (const lang of LANGS) {
    const t = CHAT_COPY[lang];
    for (const key of ['block', 'unblock', 'blockConfirm', 'keep', 'close', 'deliveryBlocked', 'composerBlocked'] as const) assert.ok(t[key].trim(), `${lang}.${key}`);
    assert.ok(t.blockTitle('Aigerim').includes('Aigerim') && t.blockBody('Aigerim').includes('Aigerim') && t.blockedByMe('Aigerim').includes('Aigerim'), lang);
  }
});

/* --------------------------------------------------------------- dialogs */

function LegacyDialog({ enabled, onClose }: { enabled: boolean; onClose: () => void }) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const focusRef = useRef<HTMLButtonElement>(null);
  useDialogFocus({ open: true, onClose, dialogRef, initialFocusRef: focusRef, enabled });
  return <div ref={dialogRef} role="dialog"><button ref={focusRef} type="button">x</button></div>;
}

test('dialogs: the legacy focus hook stands down under V12, so Escape closes once', async () => {
  for (const [enabled, expected] of [[true, 1], [false, 0]] as const) {
    let closes = 0;
    const view = await mount(<LegacyDialog enabled={enabled} onClose={() => { closes += 1; }} />);
    try {
      await act(async () => { view.doc.dispatchEvent(new view.window.KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
      assert.equal(closes, expected, `enabled=${enabled}`);
    } finally { await view.cleanup(); }
  }
  for (const file of ['src/components/AuthModal.tsx', 'src/components/BetaFeedbackModal.tsx', 'src/components/DirectChatTab.tsx', 'src/components/AIAssistantTab.tsx']) {
    assert.match(read(file), /useDialogFocus\(\{[\s\S]*?enabled: !renderV12[\s\S]*?\}\);/, file);
  }
});

/* ------------------------------------------------------ layout and copy */

test('Tutor 1024-1279 px: module names get the room (icons hidden), history starts collapsed below 1280 px', () => {
  const css = read('src/design/v12/tutor/tutor.css');
  const block = css.match(/@media \(min-width: 1024px\) and \(max-width: 1279px\) \{([\s\S]*?)\n\}/)?.[1] ?? '';
  assert.match(block, /\.v12-module__icon \{ display: none; \}/);
  assert.match(block, /\.v12-tutor__workspace--history \{ grid-template-columns: 232px minmax\(0, 1fr\); \}/);
  assert.match(block, /\.v12-composer__hint \{ position: absolute; width: 1px;/, 'hint stays for assistive technology');
  assert.match(read('src/design/v12/tutor/TutorV12.tsx'), /useState\(\(\) => typeof window === 'undefined' \|\| typeof window\.matchMedia !== 'function' \|\| window\.matchMedia\('\(min-width: 1280px\)'\)\.matches\)/);
  assert.match(css, /\.v12-module__description \{ display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2;[^}]*white-space: normal; \}/);
});

test('narrow phones: header keeps the page name; dialog titles hyphenate instead of splitting letters', () => {
  const shell = read('src/design/v12/app/shell.css');
  assert.match(shell, /@media \(max-width: 379px\) \{[\s\S]*?\.v12-header__lang svg \{ display: none; \}[\s\S]*?\.v12-header__page \{ font-size: var\(--v12-text-caption\); line-height: 1\.15; -webkit-line-clamp: 3; hyphens: auto; \}/);
  assert.match(read('src/design/v12/components.css'), /@media \(max-width: 379px\) \{\s*\.v12-dialog__title \{[^}]*hyphens: auto;/);
});

test('copy: RU/KK use the navigation name of the Tutor; the drop zone does not start with "or"', () => {
  const cyrillic = /[А-Яа-яЁёӘәҒғҚқҢңӨөҰұҮүІіҺһ]/;
  for (const file of ['src/design/v12/library/libraryCopy.ts', 'src/components/DocumentsTab.tsx', 'src/components/ImagesPanel.tsx']) {
    for (const line of read(file).split('\n')) if (line.includes('AI Tutor')) assert.ok(!cyrillic.test(line), `${file}: ${line.trim().slice(0, 80)}`);
  }
  for (const lang of LANGS) assert.doesNotMatch(LIBRARY_COPY[lang].dropHint, /^(или|немесе|or)\b/i, lang);
  assert.ok(LIBRARY_COPY.ru.select('X').includes('ИИ-Тьютор') && LIBRARY_COPY.kk.attachNamed('X').includes('ЖИ-Тьютор'));
});
