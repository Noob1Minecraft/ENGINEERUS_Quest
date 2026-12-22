// Test cases for tests/v12-admin.test.ts (Phase 10).
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { JSDOM } from 'jsdom';
import type { AdminController, AdminGateState } from '../../src/components/adminController';
import type { AdminFeedback, AdminSummary, AdminUserSearchResult } from '../../src/admin/adminApi';
import type { Language } from '../../src/types';
import { AdminTab } from '../../src/components/AdminTab';
import { AdminGateV12, AdminV12 } from '../../src/design/v12/admin/AdminV12';
import { ADMIN_COPY } from '../../src/design/v12/admin/adminCopy';

const read = (file: string) => readFileSync(path.resolve(file), 'utf8').replace(/\r\n/g, '\n');
const sha = (text: string) => createHash('sha256').update(text).digest('hex');
const noop = () => undefined;
const dom = (element: React.ReactElement) => new JSDOM(renderToStaticMarkup(element)).window.document;
const ME = '00000000-0000-4000-8000-000000000011';
const OTHER = '00000000-0000-4000-8000-000000000101';
const feedbackRow = (id: string, status: AdminFeedback['status']): AdminFeedback => ({
  id, category: 'bug', rating: 2, product_area: 'ai_tutor', message: `Message ${id}`, status, created_at: '2026-12-16T09:00:00.000Z', reviewed_at: null, reviewed_by: null,
  submitter_id: OTHER, submitter_username: 'arman.zh', submitter_display_name: 'Arman', submitter_avatar_url: null,
});
const admin = (id: string, name: string): AdminSummary => ({ user_id: id, role: 'admin', granted_at: '2026-11-01T00:00:00.000Z', granted_by: null, username: name.toLowerCase(), display_name: name, avatar_url: null });

/** AdminTab's real controller (legacy copy and handlers), captured during a static render. */
function base(lang: Language): AdminController {
  let captured: AdminController | undefined;
  renderToStaticMarkup(<AdminTab lang={lang} currentUserId={ME} renderV12={c => { captured = c; return null; }} />);
  return captured!;
}
const ready = (lang: Language, extra: Partial<AdminController> = {}): AdminController => {
  const rows = [feedbackRow('f1', 'new'), feedbackRow('f2', 'resolved')];
  return { ...base(lang), status: 'ready', feedback: rows, selectedFeedbackId: 'f1', selectedFeedback: rows[0], admins: [admin(ME, 'Me'), admin(OTHER, 'Arman')], ...extra };
};

/* ------------------------------------------------- legacy and permissions */

test('legacy AdminTab view is byte-identical; renderV12 runs after every hook and handler', () => {
  const source = read('src/components/AdminTab.tsx');
  assert.equal(sha(source.slice(source.indexOf("  if (status === 'loading')"))), '1a6984056f4946b84a10639cff55c91bbbda359027c6afb52d9eb156a7df3213');
  const branch = source.indexOf('  if (renderV12) {');
  for (const marker of ['useEffect(', 'useCallback(', 'useState(', 'const promote = async', 'const revoke = async']) assert.ok(source.lastIndexOf(marker) < branch, marker);
  // Legacy revoke keeps its native confirmation and then runs the unchanged request part.
  assert.match(source, /const revoke = async \(userId: string\) => \{\n    if \(!window\.confirm\(t\.confirmRevoke\)\) return;\n    await revokeConfirmed\(userId\);\n  \};/);
  assert.match(source, /const revokeConfirmed = async \(userId: string\) => \{\n    setBusyId\(userId\); setActionError\(null\); setNotice\(null\);\n    try \{\n      await revokeAdmin\(userId\);/);
  assert.ok(dom(<AdminTab lang="ru" currentUserId={ME} />).body.textContent?.includes('Загружаем административные данные'), 'legacy renders without renderV12');
});

test('App: AdminTab mounts only after the server-backed check; the V12 gate only presents states', () => {
  const app = read('src/App.tsx');
  assert.match(app, /const allowed = await loadAdminAccess\(\);\n\s+if \(adminAccessAttempt\.current === attempt\) setAdminAccess\(allowed \? 'allowed' : 'denied'\);/);
  assert.match(app, /showAdmin=\{adminAccess === 'allowed'\}/);
  // The only AdminTab element sits in the branch reached when auth.user exists and adminAccess === 'allowed'.
  assert.equal((app.match(/<AdminTab\b/g) ?? []).length, 1);
  assert.match(app, /!auth\.user \? <ErrorState[\s\S]*?: adminAccess === 'loading' \|\| adminAccess === 'idle' \? <LoadingState[\s\S]*?: adminAccess === 'allowed' \? <AdminTab lang=\{lang\} currentUserId=\{auth\.user\.id\}/);
  assert.match(app, /\{activeTab === 'admin' && AdminGateView && !\(auth\.user && adminAccess === 'allowed'\) && \(\n\s+<AdminGateView/);
  assert.match(app, /\{activeTab === 'admin' && !\(AdminGateView && !\(auth\.user && adminAccess === 'allowed'\)\) && \(/);
  const gate = read('src/design/v12/admin/AdminV12.tsx');
  const gateBody = gate.slice(gate.indexOf('export function AdminGateV12'), gate.indexOf('/** V12 Admin panel.'));
  assert.doesNotMatch(gateBody, /apiFetch|loadAdmin|fetch\(|AdminTab|is_admin/, 'the gate never loads data or decides access');
  // Server enforcement is untouched by this phase.
  const server = read('server/routes/admin.ts');
  assert.match(server, /const protectedRoute = \[authenticate, rateLimiter, requireAdmin\];/);
});

for (const lang of ['ru', 'kk', 'en'] as Language[]) {
  test(`access gate states use App's texts and expose no admin data (${lang})`, async () => {
    const t = ADMIN_COPY[lang];
    const expected: Record<AdminGateState, string> = { guest: t.gateGuestTitle, loading: t.gateLoading, error: t.gateErrorTitle, denied: t.gateDeniedTitle };
    const app = read('src/App.tsx');
    for (const state of Object.keys(expected) as AdminGateState[]) {
      const doc = dom(<AdminGateV12 state={state} lang={lang} onSignIn={noop} onRetry={noop} />);
      const text = state === 'loading' ? doc.querySelector('[role="status"]')?.getAttribute('aria-label') : doc.body.textContent;
      assert.ok(text?.includes(expected[state]), `${state}`);
      assert.ok(app.includes(expected[state]), `${state} text is App's legacy text`);
      assert.equal(doc.querySelector('.v12-admin__feedback, .v12-admin__roles'), null);
    }
  });
}

/* ------------------------------------------------------------- presentation */

test('feedback inbox and detail show only API fields, with the three workflow states', () => {
  const c = ready('en');
  const doc = dom(<AdminV12 controller={c} />);
  const rows = [...doc.querySelectorAll('.v12-admin__row')];
  assert.equal(rows.length, 2);
  assert.equal(rows[0].getAttribute('aria-current'), 'true');
  assert.deepEqual(rows.map(row => row.querySelector('.v12-badge')?.textContent), [c.copy.new, c.copy.resolved]);
  assert.equal(doc.getElementById('v12-admin-detail')?.textContent, 'Arman');
  const meta = doc.querySelector('.v12-admin__meta')?.textContent ?? '';
  assert.match(meta, /2 \/ 5/);
  assert.match(meta, /AI Tutor/);
  assert.match(meta, /Bug/);
  const select = doc.querySelector('.v12-admin__status select') as HTMLSelectElement;
  assert.deepEqual([...select.options].map(option => option.value), ['new', 'reviewed', 'resolved']);
  assert.equal(dom(<AdminV12 controller={{ ...c, busyId: 'f1' }} />).querySelector('.v12-admin__status select')?.hasAttribute('disabled'), true);
  assert.doesNotMatch(doc.body.innerHTML, /email|phone|telegram|service_role|raw_user_meta_data/i);
  const empty = dom(<AdminV12 controller={{ ...c, feedback: [], selectedFeedback: null, selectedFeedbackId: null }} />);
  assert.match(empty.body.textContent ?? '', new RegExp(c.copy.emptyFeedback));
});

test('administrators: no self-revoke, search limits, grant only for non-admins', () => {
  const c = ready('ru', { section: 'admins', query: 'ар', results: [{ user_id: OTHER, username: 'arman', display_name: 'Arman', avatar_url: null, is_admin: true }, { user_id: 'u3', username: 'dana', display_name: 'Dana', avatar_url: null, is_admin: false }] as AdminUserSearchResult[] });
  const doc = dom(<AdminV12 controller={c} />);
  const current = [...doc.querySelectorAll('.v12-admin__roles .v12-card')[0].querySelectorAll('.v12-admin__person')];
  assert.equal(current[0].querySelector('button'), null, 'own account cannot be revoked from the UI');
  assert.match(current[0].textContent ?? '', new RegExp(c.copy.current));
  assert.equal(current[1].querySelector('button')?.textContent, c.copy.removeAdmin);
  const input = doc.querySelector('.v12-admin__search input') as HTMLInputElement;
  assert.deepEqual([input.minLength, input.maxLength], [2, 80]);
  const results = [...doc.querySelectorAll('.v12-admin__roles .v12-card')[1].querySelectorAll('.v12-admin__person')];
  assert.equal(results[0].querySelector('button'), null);
  assert.equal(results[1].querySelector('button')?.textContent, c.copy.makeAdmin);
  const short = dom(<AdminV12 controller={{ ...c, query: 'a', results: [] }} />);
  assert.equal(short.querySelector('.v12-admin__search button[type="submit"]')?.hasAttribute('disabled'), true);
});

test('loading and error states use the legacy copy and retry', () => {
  const c = base('kk');
  assert.equal(c.status, 'loading');
  assert.equal(dom(<AdminV12 controller={c} />).querySelector('[role="status"]')?.getAttribute('aria-label'), c.copy.loading);
  const error = dom(<AdminV12 controller={{ ...c, status: 'error' }} />);
  assert.match(error.querySelector('[role="alert"]')?.textContent ?? '', new RegExp(c.copy.error));
  assert.equal(error.querySelector('[role="alert"] button')?.textContent, c.copy.retry);
});

/* --------------------------------------------------- interactive (real owner) */

async function mount(element: React.ReactElement, stub: (url: string, init?: RequestInit) => Promise<Response>) {
  const window = new JSDOM('<html><body><div id="root"></div></body></html>', { url: 'http://localhost/' }).window;
  const saved = new Map<string, PropertyDescriptor | undefined>();
  const globals: Record<string, unknown> = { window, document: window.document, HTMLElement: window.HTMLElement, Node: window.Node, IS_REACT_ACT_ENVIRONMENT: true, fetch: (url: string, init?: RequestInit) => stub(String(url), init) };
  for (const [key, value] of Object.entries(globals)) { saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key)); Object.defineProperty(globalThis, key, { configurable: true, writable: true, value }); }
  Object.assign(window.HTMLElement.prototype, { attachEvent() {}, detachEvent() {} });
  Object.assign(window.HTMLDialogElement.prototype, { showModal(this: HTMLDialogElement) { this.setAttribute('open', ''); }, close(this: HTMLDialogElement) { this.removeAttribute('open'); } });
  Object.assign(window, { confirm: () => { throw new Error('native confirm must not be used by V12'); } });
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
type Call = { method: string; url: string; body?: unknown };
const json = (payload: unknown, status = 200) => new Response(status === 204 ? null : JSON.stringify(payload), { status, headers: { 'Content-Type': 'application/json' } });

function server(calls: Call[], options: { revokeStatus?: number } = {}) {
  let admins = [admin(ME, 'Me'), admin(OTHER, 'Arman')];
  let rows = [feedbackRow('f1', 'new')];
  return async (url: string, init?: RequestInit) => {
    const method = init?.method ?? 'GET';
    calls.push({ method, url, body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined });
    if (url === '/api/admin/feedback?limit=25') return json({ feedback: rows, next_cursor: null });
    if (url === '/api/admin/admins') return json({ admins });
    if (url === '/api/admin/feedback/f1/status') { rows = [{ ...rows[0], status: 'reviewed' }]; return json({ feedback: rows[0] }); }
    if (url.startsWith('/api/admin/users?')) return json({ users: [{ user_id: 'u3', username: 'dana', display_name: 'Dana', avatar_url: null, is_admin: false }] });
    if (url === '/api/admin/users/u3/admin' && method === 'POST') { const a = admin('u3', 'Dana'); admins = [...admins, a]; return json({ admin: a }, 201); }
    if (url === `/api/admin/users/${OTHER}/admin` && method === 'DELETE') {
      if (options.revokeStatus) return json({ error: { code: 'last_admin_required', message: 'x' } }, options.revokeStatus);
      admins = admins.filter(a => a.user_id !== OTHER); return json(null, 204);
    }
    return json({}, 404);
  };
}

test('V12 admin actions go through AdminTab (same requests); revoke requires the V12 confirmation', async () => {
  const calls: Call[] = [];
  let latest: AdminController | null = null;
  const view = await mount(<AdminTab lang="en" currentUserId={ME} renderV12={c => { latest = c; return <AdminV12 controller={c} />; }} />, server(calls));
  try {
    assert.ok(calls.some(call => call.url === '/api/admin/feedback?limit=25') && calls.some(call => call.url === '/api/admin/admins'));
    const select = view.doc.querySelector('.v12-admin__status select') as HTMLSelectElement;
    await act(async () => { Object.getOwnPropertyDescriptor(view.window.HTMLSelectElement.prototype, 'value')!.set!.call(select, 'reviewed'); select.dispatchEvent(new view.window.Event('change', { bubbles: true })); });
    await view.settle();
    assert.deepEqual(calls.find(call => call.method === 'PATCH'), { method: 'PATCH', url: '/api/admin/feedback/f1/status', body: { status: 'reviewed' } });
    await act(async () => (view.doc.getElementById('v12-admin-tab-admins') as HTMLButtonElement).click());
    await act(async () => latest!.setQuery('da'));
    await act(async () => (view.doc.querySelector('.v12-admin__search button[type="submit"]') as HTMLButtonElement).click());
    await view.settle();
    assert.ok(calls.some(call => call.url === '/api/admin/users?query=da&limit=20'));
    const grant = [...view.doc.querySelectorAll('.v12-admin__roles button')].find(button => button.textContent === latest!.copy.makeAdmin) as HTMLButtonElement;
    // Grant (phase 2): opening the confirmation sends nothing; Cancel sends nothing; Confirm sends the POST once.
    await act(async () => grant.click());
    let grantDialog = view.doc.querySelector('dialog[open]')!;
    assert.match(grantDialog.textContent ?? '', new RegExp(ADMIN_COPY.en.grantTitle.replace('?', '\\?')));
    assert.equal(view.doc.activeElement?.textContent, ADMIN_COPY.en.cancel, 'Cancel is the default focus');
    assert.equal(calls.some(call => call.method === 'POST'), false);
    await act(async () => ([...grantDialog.querySelectorAll('button')].find(button => button.textContent === ADMIN_COPY.en.cancel) as HTMLButtonElement).click());
    assert.equal(calls.some(call => call.method === 'POST'), false, 'cancel sends nothing');
    await act(async () => grant.click());
    grantDialog = view.doc.querySelector('dialog[open]')!;
    const confirmGrant = [...grantDialog.querySelectorAll('button')].find(button => button.textContent === latest!.copy.makeAdmin) as HTMLButtonElement;
    await act(async () => { confirmGrant.click(); confirmGrant.click(); });
    await view.settle();
    assert.deepEqual(calls.filter(call => call.method === 'POST'), [{ method: 'POST', url: '/api/admin/users/u3/admin', body: {} }], 'one request even on a double click');
    // Revoke: opening the dialog sends nothing; Cancel sends nothing; Confirm sends the DELETE.
    const revokeButton = () => [...view.doc.querySelectorAll('.v12-admin__roles .v12-card')[0].querySelectorAll('button')].find(button => button.textContent === latest!.copy.removeAdmin) as HTMLButtonElement;
    await act(async () => revokeButton().click());
    const dialog = view.doc.querySelector('dialog[open]')!;
    assert.match(dialog.textContent ?? '', new RegExp(latest!.copy.confirmRevoke.replace('?', '\\?')));
    assert.equal(view.doc.activeElement?.textContent, ADMIN_COPY.en.cancel, 'Cancel is the default focus');
    await act(async () => (dialog.querySelector('.v12-button--secondary') as HTMLButtonElement).click());
    assert.equal(calls.filter(call => call.method === 'DELETE').length, 0);
    await act(async () => revokeButton().click());
    await act(async () => (view.doc.querySelector('dialog[open] .v12-button--danger') as HTMLButtonElement).click());
    await view.settle();
    assert.deepEqual(calls.filter(call => call.method === 'DELETE').map(call => call.url), [`/api/admin/users/${OTHER}/admin`]);
    assert.equal(latest!.admins.some(item => item.user_id === OTHER), false);
    assert.equal(view.doc.querySelector('.v12-admin [role="status"]')?.textContent, latest!.copy.roleUpdated);
  } finally { await view.cleanup(); }
});

test('server refusal (409 last admin) keeps the administrator and shows the legacy action error', async () => {
  const calls: Call[] = [];
  let latest: AdminController | null = null;
  const view = await mount(<AdminTab lang="ru" currentUserId={ME} renderV12={c => { latest = c; return <AdminV12 controller={c} />; }} />, server(calls, { revokeStatus: 409 }));
  try {
    await act(async () => latest!.setSection('admins'));
    await act(async () => latest!.revokeConfirmed(OTHER));
    await view.settle();
    assert.equal(latest!.admins.some(item => item.user_id === OTHER), true);
    assert.equal(view.doc.querySelector('.v12-admin [role="alert"]')?.textContent, latest!.copy.actionError);
  } finally { await view.cleanup(); }
});

/* ---------------------------------------------------------------- copy, CSS */

test('RU/KK/EN copy parity, production CSS exclusions, localhost-only fixture mirroring server denial', () => {
  const keys = Object.keys(ADMIN_COPY.en).sort();
  for (const lang of ['ru', 'kk'] as Language[]) assert.deepEqual(Object.keys(ADMIN_COPY[lang]).sort(), keys);
  const css = read('src/index.css');
  for (const file of ['../tests/v12-admin.test.ts', '../tests/fixtures/v12-admin.cases.tsx', '../docs/design/v12-admin-inventory.md', '../docs/design/v12-phase10.md', './components/adminController.ts']) assert.ok(css.includes(`@source not "${file}";`), file);
  const fixtures = read('src/design/v12/app/v12Fixtures.ts');
  const admin = fixtures.slice(fixtures.indexOf('export function installAdminFixture'));
  assert.match(admin, /if \(!import\.meta\.env\.DEV \|\| !\['localhost', '127\.0\.0\.1', '\[::1\]'\]\.includes\(location\.hostname\)\) throw/);
  assert.match(admin, /if \(role !== 'admin'\) return error\('admin_forbidden', 403\);/);
  assert.doesNotMatch(read('src/design/v12/admin/admin.css').replace(/\/\*[\s\S]*?\*\//g, ''), /#[0-9a-f]{3,8}\b|rgba?\(/i);
});
