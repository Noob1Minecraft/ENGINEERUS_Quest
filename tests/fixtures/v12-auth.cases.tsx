// Test cases for tests/v12-auth.test.ts (Phase 9).
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { JSDOM } from 'jsdom';
import type { AuthController, ErrorFallbackProps, FeedbackController } from '../../src/components/authController';
import type { Language } from '../../src/types';
import { AuthProvider } from '../../src/auth/AuthContext';
import { AuthModal } from '../../src/components/AuthModal';
import { BetaFeedbackModal } from '../../src/components/BetaFeedbackModal';
import { RootErrorBoundary } from '../../src/components/RootErrorBoundary';
import { AuthDialogV12, ErrorFallbackV12, FeedbackDialogV12 } from '../../src/design/v12/auth/AuthDialogsV12';
import { AUTH_COPY } from '../../src/design/v12/auth/authCopy';
import { TRANSLATIONS } from '../../src/data';

const read = (file: string) => readFileSync(path.resolve(file), 'utf8').replace(/\r\n/g, '\n');
const sha = (text: string) => createHash('sha256').update(text).digest('hex');
const noop = () => undefined;
const dom = (element: React.ReactElement) => new JSDOM(renderToStaticMarkup(element)).window.document;

/** AuthModal's real controller (legacy handlers, copy and Supabase configuration), captured statically. */
function authBase(lang: Language): AuthController {
  let captured: AuthController | undefined;
  renderToStaticMarkup(<AuthProvider><AuthModal isOpen lang={lang} onClose={noop} renderV12={c => { captured = c; return null; }} /></AuthProvider>);
  return captured!;
}
function feedbackBase(lang: Language): FeedbackController {
  let captured: FeedbackController | undefined;
  renderToStaticMarkup(<BetaFeedbackModal open lang={lang} productArea="ai_tutor" onClose={noop} renderV12={c => { captured = c; return null; }} />);
  return captured!;
}

/* ----------------------------------------------------- legacy preservation */

test('legacy AuthModal, BetaFeedbackModal and error fallback markup are byte-identical; production entry untouched', () => {
  const auth = read('src/components/AuthModal.tsx');
  const labels = auth.indexOf('  const closeAccountLabel'), views = auth.indexOf('  if (auth.user) {');
  assert.equal(sha(auth.slice(labels, views)), '3a621a413deddd0e35881d9021cfc1810d8d61637c6a56b3d9d3bb5c7fb15145', 'close labels');
  assert.equal(sha(auth.slice(views)), '1e93639a195c2af77f10c7f7c87f18557618ce6125536e64402539fbd6bfaf80', 'signed-in and sign-in views');
  const authBranch = auth.indexOf('  if (renderV12) {');
  assert.ok(auth.lastIndexOf('useDialogFocus(') < authBranch && auth.indexOf('  const handleSubmit') < authBranch && authBranch < auth.indexOf('  if (!isOpen) return null;'));
  const feedback = read('src/components/BetaFeedbackModal.tsx');
  assert.equal(sha(feedback.slice(feedback.indexOf('  return <div className="eq-dialog-backdrop">'))), '78c4d09c5a74281cd28ca0ee220c46870a1968099b367eb8dea6d9ed88205114');
  assert.ok(feedback.lastIndexOf('useDialogFocus(') < feedback.indexOf('  if (renderV12) {'));
  const boundary = read('src/components/RootErrorBoundary.tsx');
  assert.equal(sha(boundary.slice(boundary.indexOf('    return (\n      <main role="alert"'))), '9707693ea6c2d2a1976dc6c84475bb661ff63bac585f12d6c78c07df9ac7fb46');
  // The legacy entry keeps the legacy fallback; the V12 fallback exists only in the flag-gated V12 entry.
  assert.doesNotMatch(read('src/main.tsx'), /renderFallback|ErrorFallbackV12/, 'legacy entry has no V12 fallback');
  assert.match(read('src/design/v12/app/v12Entry.tsx'), /<RootErrorBoundary renderFallback=\{\(props\) => <ErrorFallbackV12 \{\.\.\.props\} theme=\{readStoredTheme\(\)\} \/>\}>/);
  // Without renderV12 the legacy dialogs render.
  assert.ok(dom(<AuthProvider><AuthModal isOpen lang="ru" onClose={noop} /></AuthProvider>).querySelector('.eq-auth-dialog'));
  assert.ok(dom(<BetaFeedbackModal open lang="ru" productArea="other" onClose={noop} />).querySelector('#beta-feedback-title'));
});

test('App wires the V12 dialogs only through DEV chrome slots', () => {
  const app = read('src/App.tsx');
  assert.match(app, /const AuthDialogView = v11Chrome\?\.AuthDialog;/);
  assert.match(app, /const FeedbackDialogView = v11Chrome\?\.FeedbackDialog;/);
  assert.match(app, /\{\.\.\.\(AuthDialogView \? \{ renderV12: \(controller: AuthController\) => <AuthDialogView controller=\{controller\} \/> \} : \{\}\)\}/);
  assert.match(app, /\{\.\.\.\(FeedbackDialogView \? \{ renderV12: \(controller: FeedbackController\) => <FeedbackDialogView controller=\{controller\} \/> \} : \{\}\)\}/);
  const preview = read('src/design/v12/app/preview.tsx');
  assert.match(preview, /<RootErrorBoundary renderFallback=\{props => <ErrorFallbackV12 \{\.\.\.props\}/);
});

/* -------------------------------------------------------- authentication */

test('sign-in and registration keep the legacy fields, validation and providers only', () => {
  const base = { ...authBase('ru'), configured: true };
  const t = AUTH_COPY.ru;
  const signIn = dom(<AuthDialogV12 controller={base} />);
  const inputs = [...signIn.querySelectorAll('form input')] as HTMLInputElement[];
  assert.deepEqual(inputs.map(input => [input.type, input.required, input.getAttribute('autocomplete')]), [['email', true, 'email'], ['password', true, 'current-password']]);
  assert.equal(signIn.querySelector('form button[type="submit"]')?.textContent, TRANSLATIONS.ru.loginBtn);
  assert.equal(signIn.querySelectorAll('.v12-segment').length, 2);
  const buttons = [...signIn.querySelectorAll('button')].map(button => button.textContent ?? '');
  assert.ok(buttons.includes(t.google));
  const text = signIn.body.textContent ?? '';
  assert.doesNotMatch(text, /забыли|восстановить пароль|forgot|reset password|GitHub|Apple|Microsoft|magic link|телефон|phone/i, 'no unsupported recovery or providers');
  const register = dom(<AuthDialogV12 controller={{ ...base, isRegister: true }} />);
  const name = register.querySelector('input[autocomplete="nickname"]') as HTMLInputElement;
  assert.equal(name.required, true);
  assert.equal(register.querySelector('input[type="password"]')?.getAttribute('autocomplete'), 'new-password');
  assert.equal(register.querySelector('form button[type="submit"]')?.textContent, TRANSLATIONS.ru.registerBtn);
});

test('auth states: not configured, busy, error, confirmation notice and signed-in account', () => {
  const base = authBase('en');
  assert.equal(base.configured, false, 'tests run without Supabase configuration');
  const off = dom(<AuthDialogV12 controller={base} />);
  assert.match(off.body.textContent ?? '', new RegExp(AUTH_COPY.en.notConfigured));
  assert.equal((off.querySelector('form button[type="submit"]') as HTMLButtonElement).disabled, true);
  assert.equal(([...off.querySelectorAll('button')].find(b => b.textContent === AUTH_COPY.en.google) as HTMLButtonElement).disabled, true);
  const busy = dom(<AuthDialogV12 controller={{ ...base, configured: true, submitting: true }} />);
  assert.equal((busy.querySelector('form button[type="submit"]') as HTMLButtonElement).disabled, true);
  const error = dom(<AuthDialogV12 controller={{ ...base, configured: true, errorMsg: 'Incorrect email or password.' }} />);
  assert.equal(error.querySelector('[role="alert"]')?.textContent, 'Incorrect email or password.');
  const info = dom(<AuthDialogV12 controller={{ ...base, configured: true, isRegister: true, infoMsg: 'Check your email to confirm your account before signing in.' }} />);
  assert.equal(info.querySelector('[role="status"]')?.textContent, 'Check your email to confirm your account before signing in.');
  const account = dom(<AuthDialogV12 controller={{ ...base, user: { email: 'engineer@example.test' } }} />);
  assert.match(account.body.textContent ?? '', /engineer@example\.test/);
  assert.equal(account.querySelector('form'), null);
  assert.ok([...account.querySelectorAll('button')].some(button => button.textContent === AUTH_COPY.en.signOut));
});

test('the V12 auth controller is wired to the legacy handlers', () => {
  const auth = read('src/components/AuthModal.tsx');
  for (const wire of ['submit: (event) => { void handleSubmit(event); }', 'signInWithGoogle: () => { void handleGoogleSignIn(); }', 'signOut: () => { void handleLogout(); }', 'configured: auth.configured']) assert.ok(auth.includes(wire), wire);
});

/* --------------------------------------------------------------- jsdom */

async function mount(element: React.ReactElement, stub: (url: string, init?: RequestInit) => Promise<Response> = async () => new Response('{}')) {
  const window = new JSDOM('<html><body><div id="root"></div></body></html>', { url: 'http://localhost/' }).window;
  const saved = new Map<string, PropertyDescriptor | undefined>();
  const globals: Record<string, unknown> = { window, document: window.document, HTMLElement: window.HTMLElement, Node: window.Node, IS_REACT_ACT_ENVIRONMENT: true, fetch: (url: string, init?: RequestInit) => stub(String(url), init) };
  for (const [key, value] of Object.entries(globals)) { saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key)); Object.defineProperty(globalThis, key, { configurable: true, writable: true, value }); }
  Object.assign(window.HTMLElement.prototype, { attachEvent() {}, detachEvent() {} });
  Object.assign(window, { requestAnimationFrame: (cb: FrameRequestCallback) => window.setTimeout(() => cb(0), 0), cancelAnimationFrame: (id: number) => window.clearTimeout(id) });
  Object.assign(window.HTMLDialogElement.prototype, { showModal(this: HTMLDialogElement) { this.setAttribute('open', ''); }, close(this: HTMLDialogElement) { this.removeAttribute('open'); } });
  const root = createRoot(window.document.getElementById('root')!, { onCaughtError: () => {} });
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

test('V12 auth dialog sends mode changes, submit and Google to the controller', async () => {
  const calls: string[] = [];
  const controller: AuthController = {
    ...authBase('kk'), configured: true,
    setIsRegister: value => calls.push(`register:${value}`), submit: event => { event.preventDefault(); calls.push('submit'); }, signInWithGoogle: () => calls.push('google'),
    email: 'a@b.test', password: 'secret-value',
  };
  const view = await mount(<AuthDialogV12 controller={controller} />);
  try {
    assert.equal(view.doc.querySelector('dialog')?.hasAttribute('open'), true);
    assert.equal(view.doc.activeElement?.getAttribute('type'), 'email', 'initial focus on the email field (legacy)');
    await act(async () => ([...view.doc.querySelectorAll('.v12-segment')][1] as HTMLElement).click());
    await act(async () => (view.doc.querySelector('form button[type="submit"]') as HTMLButtonElement).click());
    await act(async () => ([...view.doc.querySelectorAll('button')].find(b => b.textContent === AUTH_COPY.kk.google) as HTMLButtonElement).click());
    assert.deepEqual(calls, ['register:true', 'submit', 'google']);
  } finally { await view.cleanup(); }
});

test('V12 feedback dialog submits through BetaFeedbackModal (same body), then shows success; errors keep the form', async () => {
  const bodies: unknown[] = [];
  let fail = false;
  let latest: FeedbackController | null = null;
  const stub = async (url: string, init?: RequestInit) => {
    if (url === '/api/beta/feedback') { bodies.push(JSON.parse(String(init?.body))); return fail ? new Response(JSON.stringify({ error: { code: 'x', message: 'x' } }), { status: 500 }) : new Response('{}'); }
    return new Response('{}', { status: 404 });
  };
  const view = await mount(<BetaFeedbackModal open lang="en" productArea="ai_tutor" onClose={noop} renderV12={c => { latest = c; return <FeedbackDialogV12 controller={c} />; }} />, stub);
  try {
    const selects = [...view.doc.querySelectorAll('.v12-beta-feedback select')] as HTMLSelectElement[];
    assert.equal(view.doc.activeElement, selects[0], 'initial focus on Category (legacy)');
    assert.deepEqual([...selects[0].options].map(option => option.value), ['bug', 'confusing_ux', 'feature_request', 'ai_answer_quality', 'project_engimatch', 'other']);
    assert.equal(selects[1].value, '4', 'default rating 4 (legacy)');
    const choose = async (select: HTMLSelectElement, value: string) => act(async () => {
      Object.getOwnPropertyDescriptor(view.window.HTMLSelectElement.prototype, 'value')!.set!.call(select, value);
      select.dispatchEvent(new view.window.Event('change', { bubbles: true }));
    });
    await choose(selects[0], 'confusing_ux');
    await choose(selects[1], '2');
    const area = view.doc.querySelector('.v12-beta-feedback__area dd')?.textContent;
    assert.equal(area, 'AI Tutor');
    const textarea = view.doc.querySelector('.v12-beta-feedback textarea') as HTMLTextAreaElement;
    assert.deepEqual([textarea.required, textarea.minLength, textarea.maxLength], [true, 3, 2000]);
    fail = true;
    await act(async () => latest!.setMessage('The save button does nothing.'));
    await act(async () => (view.doc.querySelector('.v12-beta-feedback button[type="submit"]') as HTMLButtonElement).click());
    await view.settle();
    assert.equal(view.doc.querySelector('.v12-beta-feedback [role="alert"]')?.textContent, AUTH_COPY.en.fbError);
    assert.equal(latest!.message, 'The save button does nothing.', 'message kept after an error');
    fail = false;
    await act(async () => (view.doc.querySelector('.v12-beta-feedback button[type="submit"]') as HTMLButtonElement).click());
    await view.settle();
    assert.deepEqual(bodies[1], { category: 'confusing_ux', rating: 2, product_area: 'ai_tutor', message: 'The save button does nothing.' });
    assert.equal(view.doc.querySelector('.v12-beta-feedback [role="status"]')?.textContent, AUTH_COPY.en.fbSuccess);
    assert.equal(view.doc.querySelector('.v12-beta-feedback form'), null);
  } finally { await view.cleanup(); }
});

test('feedback copy matches the legacy dialog for every language', () => {
  for (const lang of ['ru', 'kk', 'en'] as Language[]) {
    const legacy = renderToStaticMarkup(<BetaFeedbackModal open lang={lang} productArea="ai_tutor" onClose={noop} />);
    const c = feedbackBase(lang);
    const t = AUTH_COPY[lang];
    for (const text of [c.title, c.warning, t.fbCategory, t.fbRating, t.fbArea, t.fbMessage, t.fbNote, ...Object.values(c.categoryLabels), c.productAreaLabel]) assert.ok(legacy.includes(text), `${lang}: ${text}`);
  }
});

for (const lang of ['ru', 'kk', 'en'] as Language[]) {
  test(`V12 error fallback shows only the boundary's copy (${lang})`, async () => {
    let received: ErrorFallbackProps | null = null;
    function Broken(): React.ReactElement { throw new Error('private-user-value secret-token internal-stack'); }
    const window = new JSDOM('<html><body><div id="root"></div></body></html>', { url: 'http://localhost/' }).window;
    window.localStorage.setItem('lang', lang);
    const view = await mount(
      <RootErrorBoundary renderFallback={props => { received = props; return <ErrorFallbackV12 {...props} theme="dark" />; }}><Broken /></RootErrorBoundary>,
    );
    try {
      // The mount window has its own storage; the boundary falls back to <html lang>, defaulting to RU.
      assert.deepEqual(Object.keys(received!).sort(), ['help', 'language', 'onReload', 'reload', 'title']);
      const fallback = view.doc.querySelector('main[role="alert"]')!;
      assert.equal(fallback.closest('[data-theme]')?.getAttribute('data-theme'), 'dark');
      assert.match(fallback.textContent ?? '', new RegExp(received!.title.replace('.', '\\.')));
      assert.doesNotMatch(view.doc.body.innerHTML, /private-user-value|secret-token|internal-stack|Error:/);
      assert.equal(fallback.querySelectorAll('button').length, 1);
    } finally { await view.cleanup(); window.close(); }
  });
}

/* ------------------------------------------------- destructive confirmation */

test('Tutor "clear all": V12 asks with a dialog; legacy still asks with the same question before clearing', () => {
  const tutor = read('src/components/AIAssistantTab.tsx');
  const handler = tutor.slice(tutor.indexOf('  const handleClearSavedNotes'), tutor.indexOf('  const handleCopyText'));
  assert.match(handler, /if \(!window\.confirm\(clearSavedNotesPrompt\)\) return;\n    clearSavedNotesConfirmed\(\);/);
  for (const text of ['Барлық сақталған шешімдерді осы құрылғыдан жою керек пе?', 'Clear all saved solutions from this device?', 'Удалить все сохранённые решения с этого устройства?']) assert.ok(tutor.includes(text));
  const v12 = read('src/design/v12/tutor/TutorV12.tsx');
  assert.match(v12, /onClick=\{\(\) => setConfirmClear\(true\)\}/);
  assert.match(v12, /title=\{c\.clearSavedNotesPrompt\}/);
  assert.ok(v12.includes('<Button variant="secondary" data-autofocus onClick={() => setConfirmClear(false)}>{t.cancel}</Button><Button variant="danger" leadingIcon={<Trash2 />} onClick={() => { setConfirmClear(false); c.clearSavedNotesConfirmed(); }}>'), 'Cancel is the safe default; only Confirm clears');
  assert.doesNotMatch(v12, /c\.clearSavedNotes\b(?!Confirmed|Prompt)/, 'V12 never calls the native-confirm handler');
});

/* ---------------------------------------------------------------- copy, CSS */

test('RU/KK/EN copy parity, production CSS exclusions, localhost-only fixtures, tokens only', () => {
  const keys = Object.keys(AUTH_COPY.en).sort();
  for (const lang of ['ru', 'kk'] as Language[]) assert.deepEqual(Object.keys(AUTH_COPY[lang]).sort(), keys);
  const css = read('src/index.css');
  for (const file of ['../tests/v12-auth.test.ts', '../tests/fixtures/v12-auth.cases.tsx', '../docs/design/v12-auth-inventory.md', '../docs/design/v12-phase9.md', './components/authController.ts']) assert.ok(css.includes(`@source not "${file}";`), file);
  const fixtures = read('src/design/v12/app/v12Fixtures.ts');
  for (const name of ['installAuthFixture', 'installFeedbackFailure']) {
    assert.match(fixtures.slice(fixtures.indexOf(`export ${name === 'installAuthFixture' ? 'async ' : ''}function ${name}`)), /if \(!import\.meta\.env\.DEV \|\| !\['localhost', '127\.0\.0\.1', '\[::1\]'\]\.includes\(location\.hostname\)\) throw/, name);
  }
  assert.doesNotMatch(read('src/design/v12/auth/auth.css').replace(/\/\*[\s\S]*?\*\//g, ''), /#[0-9a-f]{3,8}\b|rgba?\(/i);
});
