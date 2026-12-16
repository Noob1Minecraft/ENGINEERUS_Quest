// Test cases for tests/v12-tutor.test.ts (Phase 4A: AI Tutor shell, five-module switcher, history, chat layout).
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { JSDOM } from 'jsdom';
import type { TutorController } from '../../src/components/tutorController';
import type { ChatMessage, ChatSession, Language } from '../../src/types';
import { buildTranscript, guidedFollowUpsAvailable, TutorV12 } from '../../src/design/v12/tutor/TutorV12';
import { planTutoring } from '../../server/ai/tutor/taskRouter';
import { GUIDED_PHRASES, TUTOR_COPY } from '../../src/design/v12/tutor/tutorCopy';

const read = (file: string) => readFileSync(path.resolve(file), 'utf8').replace(/\r\n/g, '\n');
const noop = () => undefined;
const ORDER = ['tutor', 'material', 'patent', 'engi_legal', 'engi_match'];
const LABELS = ['TUTOR AI', 'MaterialSwap', 'PatentCraft', 'EngiLegal', 'EngiMatch'];

const session = (id: string, module: string, title: string): ChatSession => ({ id, module, title, createdAt: '2026-12-13T00:00:00.000Z', updatedAt: '2026-12-13T00:00:00.000Z' } as ChatSession);
const message = (id: string, sender: 'user' | 'ai', text: string, extra: Partial<ChatMessage> = {}): ChatMessage => ({ id, sender, text, module: 'tutor', timestamp: '2026-12-13T00:00:00.000Z', ...extra } as ChatMessage);

function controller(overrides: Partial<TutorController> = {}): TutorController {
  const sessions = [session('s1', 'tutor', 'Beam reactions'), session('s2', 'material', 'Material choice')];
  return {
    lang: 'en', user: null, authenticatedUserId: 'u1',
    modules: ORDER,
    moduleInfo: id => ({ label: LABELS[ORDER.indexOf(id)] ?? id, description: `${id} description` }),
    selectedModule: 'tutor', selectModule: noop, presets: ['Preset A', 'Preset B', 'Preset C'],
    activeSubView: 'chat', setActiveSubView: noop, isFullscreen: false, setIsFullscreen: noop,
    sessions, activeSession: sessions[0], activeSessionId: 's1', selectSession: noop, createChat: async () => undefined,
    hasOlderSessions: false, loadingOlderSessions: false, loadOlderSessions: async () => undefined,
    messages: [message('m1', 'user', 'How do I start?'), message('m2', 'ai', 'Write the **equilibrium** equation.')],
    hasOlderMessages: false, loadingMessages: false, loadOlderMessages: async () => undefined,
    translateMsgText: text => text, translateSessionTitle: title => title,
    loading: false, persistenceError: null, canRetry: false, retry: noop, promptText: '', setPromptText: noop, send: noop,
    copiedId: null, copyText: noop, isSaved: () => false, toggleSave: noop,
    rename: { target: null, open: noop, title: '', setTitle: noop, submit: noop },
    remove: { target: null, open: noop, confirm: noop }, closeManagement: noop, mutationPending: false,
    savedNotes: [], filteredSavedNotes: [], searchQuery: '', setSearchQuery: noop, savedFilterModule: 'all', setSavedFilterModule: noop,
    deleteSavedNote: noop, clearSavedNotes: noop, downloadNote: noop,
    documentContext: null, imageContext: [], selectDocument: noop, selectImages: noop, removeDocument: noop, removeImage: noop,
    transcriptRef: { current: null }, messagesEndRef: { current: null },
    ...overrides,
  } as TutorController;
}
const render = (c: TutorController, onNavigate = noop) =>
  new JSDOM(renderToStaticMarkup(<TutorV12 controller={c} onNavigate={onNavigate} onRequireAuth={noop} />)).window.document;

/* -------------------------------------------------------- module switcher */

test('original MODULE_CONFIG order is the five modules in the required order', () => {
  const source = read('src/components/AIAssistantTab.tsx');
  const block = source.slice(source.indexOf('const MODULE_CONFIG'), source.indexOf('};', source.indexOf('const MODULE_CONFIG')));
  const keys = [...block.matchAll(/^\s{2}(\w+): \{ label: '([^']+)'/gm)].map(match => [match[1], match[2]]);
  assert.deepEqual(keys, ORDER.map((id, index) => [id, LABELS[index]]));
  assert.match(source, /modules: Object\.keys\(MODULE_CONFIG\)/, 'the controller passes the original order through');
});

test('V12 switcher renders all five modules as one radiogroup in controller order', () => {
  const doc = render(controller({ selectedModule: 'patent' }));
  const group = doc.querySelectorAll('.v12-modules [role="radiogroup"]');
  assert.equal(group.length, 1);
  const radios = [...group[0].querySelectorAll('[role="radio"]')];
  assert.deepEqual(radios.map(radio => radio.querySelector('.v12-module__label')?.textContent), LABELS);
  assert.deepEqual(radios.map(radio => radio.getAttribute('aria-checked')), ['false', 'false', 'true', 'false', 'false']);
  assert.deepEqual(radios.map(radio => radio.getAttribute('tabindex')), ['-1', '-1', '0', '-1', '-1'], 'roving tabindex');
  assert.equal(group[0].getAttribute('aria-label'), TUTOR_COPY.en.modulesLabel);
});

test('every module switch is wired to the original setSelectedModule handler', () => {
  const tsx = read('src/design/v12/tutor/TutorV12.tsx');
  assert.match(tsx, /onClick=\{\(\) => c\.selectModule\(id\)\}/);
  assert.match(tsx, /c\.selectModule\(c\.modules\[next\]\)/, 'arrow keys switch modules too');
  assert.match(read('src/components/AIAssistantTab.tsx'), /selectModule: setSelectedModule,/);
});

test('switching module mid-conversation says where the next message goes; EngiMatch links to its own section', () => {
  const doc = render(controller({ selectedModule: 'engi_match' }));
  const note = doc.querySelector('.v12-modules__note')?.textContent ?? '';
  assert.match(note, /Your next message goes to EngiMatch/);
  const link = [...doc.querySelectorAll('button')].find(button => button.textContent?.includes(TUTOR_COPY.en.openEngiMatch));
  assert.ok(link, 'EngiMatch keeps a route to its standalone section');
  assert.match(read('src/design/v12/tutor/TutorV12.tsx'), /onNavigate\('engimatch'\)/);
  const same = render(controller()).querySelector('.v12-modules__note')?.textContent ?? '';
  assert.doesNotMatch(same, /next message/);
});

/* ---------------------------------------------------------- history/chat */

test('history lists real sessions with module, current marker and rename/delete menus', () => {
  const doc = render(controller());
  const rows = [...doc.querySelectorAll('.v12-tutor__history .v12-history__row')];
  assert.equal(rows.length, 2);
  assert.equal(rows[0].querySelector('[aria-current="true"]')?.textContent?.includes('Beam reactions'), true);
  assert.equal(rows[1].querySelector('.v12-history__module')?.textContent, 'MaterialSwap');
  assert.equal(doc.querySelectorAll('.v12-history__menu').length, 2);
  assert.equal(doc.querySelectorAll('.v12-tutor__history-sheet .v12-history__row').length, 0, 'mobile sheet renders its list only when open');
});

test('guest sees the sign-in note and no persistent history or New chat', () => {
  const doc = render(controller({ authenticatedUserId: null, sessions: [], activeSession: null, activeSessionId: null }));
  assert.match(doc.querySelector('.v12-tutor__guest')?.textContent ?? '', /not saved without signing in/);
  assert.equal(doc.querySelector('.v12-history__list'), null);
  assert.equal([...doc.querySelectorAll('button')].some(button => button.textContent === TUTOR_COPY.en.newChat), false);
});

test('messages render with markdown, module badge and Copy/Save; transient replies get no actions', () => {
  const doc = render(controller({ messages: [message('m1', 'user', 'Q'), message('m2', 'ai', 'A **b**'), message('m3', 'ai', 'Off topic', { transient: true })] }));
  const ai = [...doc.querySelectorAll('.v12-msg--ai')];
  assert.equal(ai.length, 2);
  assert.equal(ai[0].querySelector('strong')?.textContent, 'b');
  assert.equal(ai[0].querySelectorAll('.v12-msg__actions button').length, 2);
  assert.equal(ai[1].querySelector('.v12-msg__actions'), null);
  assert.match(ai[1].textContent ?? '', /Outside engineering/);
});

test('prompt suggestions appear only for a fresh conversation, as in the legacy view', () => {
  assert.equal(render(controller({ messages: [message('w', 'ai', 'Hi')] })).querySelectorAll('.v12-preset').length, 3);
  assert.equal(render(controller()).querySelectorAll('.v12-preset').length, 0);
  assert.match(read('src/design/v12/tutor/TutorV12.tsx'), /c\.setPromptText\(preset\); c\.send\(preset\);/);
});

test('loading, delivery failure and persistence error with retry are shown from controller state', () => {
  const doc = render(controller({
    loading: true, persistenceError: 'Could not send', canRetry: true,
    messages: [message('m1', 'user', 'Q', { deliveryState: 'failed' })],
  }));
  assert.match(doc.querySelector('.v12-thinking[role="status"]')?.textContent ?? '', /Checking the given conditions/);
  const failed = doc.querySelector('.v12-msg--failed');
  assert.match(failed?.textContent ?? '', /Save not confirmed/);
  assert.ok([...(failed?.querySelectorAll('button') ?? [])].some(button => button.textContent === TUTOR_COPY.en.retry), 'retry sits on the failed message');
  const alert = doc.querySelector('.v12-tutor__chat > .v12-tutor__error[role="alert"]');
  assert.match(alert?.textContent ?? '', /Could not send/);
  assert.equal(alert?.querySelectorAll('button').length, 0, 'no duplicate Retry while the inline one is shown');
  assert.equal(doc.querySelector('.v12-composer__send')?.hasAttribute('disabled'), true);
  // Failed message not in this conversation: the alert carries the Retry.
  const other = render(controller({ persistenceError: 'Could not send', canRetry: true }));
  assert.ok([...other.querySelectorAll('.v12-tutor__error button')].some(button => button.textContent === TUTOR_COPY.en.retry));
});

test('composer keeps Enter-to-send and Shift+Enter, and the attachment picker', () => {
  const tsx = read('src/design/v12/tutor/TutorV12.tsx');
  assert.match(tsx, /event\.key === 'Enter' && !event\.shiftKey/);
  assert.match(tsx, /<AiAttachmentPicker lang=\{c\.lang\}/);
});

test('RU, KK and EN copy define every key', () => {
  const keys = Object.keys(TUTOR_COPY.en).sort();
  for (const lang of ['ru', 'kk'] as Language[]) assert.deepEqual(Object.keys(TUTOR_COPY[lang]).sort(), keys);
  for (const lang of ['ru', 'kk', 'en'] as Language[]) {
    const doc = render(controller({ lang }));
    assert.equal(doc.querySelector('h1')?.textContent, TUTOR_COPY[lang].title);
  }
});

/* ------------------------------------------------------ preserved legacy */

test('legacy AIAssistantTab JSX is byte-identical to the Phase 3 snapshot', () => {
  const source = read('src/components/AIAssistantTab.tsx');
  const legacy = source.slice(source.indexOf('  return (\n    <div\n      className={`eq-ai-workspace'));
  assert.equal(createHash('sha256').update(legacy).digest('hex'), 'd29545a76b22aadbaf6d516fa6014f0431b7674ab123e655dcab3ed168c1bb4f');
  assert.ok(source.indexOf('if (renderV12)') < source.indexOf('  return (\n    <div\n      className={`eq-ai-workspace'), 'V12 branch returns after all hooks');
});

test('controller maps to the existing handlers, not new behaviour', () => {
  const source = read('src/components/AIAssistantTab.tsx');
  for (const pattern of [
    /send: \(text\) => \{ void handleSendPrompt\(text\); \}/,
    /if \(failedSubmission\) void handleSendPrompt\(undefined, failedSubmission\)/,
    /submit: \(\) => \{ if \(renameTarget\) void handleRenameChat\(renameTarget\.id, newTitleInput\); \}/,
    /confirm: \(\) => \{ if \(deleteTarget\) void handleDeleteChat\(deleteTarget\.id\); \}/,
  ]) assert.match(source, pattern);
});

test('App mounts the V12 Tutor only through the DEV-only chrome slot', () => {
  const app = read('src/App.tsx');
  assert.match(app, /const TutorPage = v11Chrome\?\.Tutor;/);
  assert.match(app, /\.\.\.\(TutorPage \? \{ renderV12:/);
  assert.match(read('src/design/v12/app/ApplicationChromeV12.tsx'), /Tutor: TutorV12,/);
});

test('tutor demo fixture is localhost DEV only and labels replies as non-AI', () => {
  const fixtures = read('src/design/v12/app/v12Fixtures.ts');
  const body = fixtures.slice(fixtures.indexOf('export function installTutorFixture'));
  assert.match(body, /if \(!import\.meta\.env\.DEV \|\| !\['localhost', '127\.0\.0\.1', '\[::1\]'\]\.includes\(location\.hostname\)\) throw/);
  assert.match(body, /\[Демо-ответ фикстуры, не ИИ\]/);
  assert.match(body, /\[Fixture demo reply, not AI\]/);
  assert.match(body, /if \(url\.origin !== location\.origin\) return previous\(input, init\);/);
});

test('V12 Tutor files stay out of the production Tailwind scan', () => {
  const css = read('src/index.css');
  for (const file of ['../tests/v12-tutor.test.ts', '../tests/fixtures/v12-tutor.cases.tsx', '../docs/design/v12-tutor-inventory.md', '../docs/design/v12-phase4a.md', '../docs/design/v12-phase4b.md']) {
    assert.ok(css.includes(`@source not "${file}";`), file);
  }
});

/* ------------------------------------------------------------- Phase 4B */

test('guided follow-up phrases are ones the server tutor router already recognises', () => {
  const history = [
    { id: '1', sender: 'user' as const, text: 'Find the support reactions of a 6 m beam with a 10 kN load at midspan', module: 'tutor' as const, timestamp: '1' },
    { id: '2', sender: 'ai' as const, text: 'Start with the free-body diagram.', module: 'tutor' as const, timestamp: '2' },
  ];
  for (const lang of ['ru', 'kk', 'en'] as Language[]) {
    const phrases = GUIDED_PHRASES[lang];
    const hint = planTutoring(phrases.hint, history);
    assert.equal(hint.mode, 'hint', `${lang} hint`);
    assert.equal(hint.followUp, true);
    assert.ok(hint.anchorTask, 'anchored to the current task');
    const step = planTutoring(phrases.step, history);
    assert.equal(step.mode, 'step_by_step', `${lang} step`);
    assert.equal(step.followUp, true);
    const simpler = planTutoring(phrases.simpler, history);
    assert.equal(simpler.mode, 'hint', `${lang} simpler`);
    assert.equal(simpler.followUp, true);
    assert.equal(planTutoring(`${phrases.check}RA = 5 kN`, history).mode, 'check_my_solution', `${lang} check`);
    for (const phrase of [phrases.hint, phrases.step, phrases.simpler]) {
      assert.notEqual(planTutoring(phrase, history).mode, 'full_explanation', 'no one-tap full solution');
    }
  }
});

test('guided follow-ups show only for a completed TUTOR AI reply', () => {
  const base = controller();
  assert.equal(guidedFollowUpsAvailable(base), true);
  assert.equal(guidedFollowUpsAvailable({ ...base, selectedModule: 'material' }), false);
  assert.equal(guidedFollowUpsAvailable({ ...base, loading: true }), false);
  assert.equal(guidedFollowUpsAvailable({ ...base, activeSession: session('s2', 'material', 'Material choice') }), false);
  assert.equal(guidedFollowUpsAvailable({ ...base, messages: [...base.messages, message('t', 'ai', 'Off', { transient: true })] }), false);
  assert.equal(guidedFollowUpsAvailable({ ...base, messages: [message('w', 'ai', 'Welcome')] }), false, 'needs a learner message first');
  const doc = render(base);
  const chips = [...doc.querySelectorAll('.v12-guided__chip')].map(chip => chip.textContent);
  assert.deepEqual(chips, [GUIDED_PHRASES.en.hint, GUIDED_PHRASES.en.step, GUIDED_PHRASES.en.simpler, TUTOR_COPY.en.guidedCheck]);
  assert.equal(doc.querySelector('.v12-guided')?.getAttribute('role'), 'group');
});

test('a draft hides one-tap guided sends (the existing handler clears the composer)', () => {
  const chips = [...render(controller({ promptText: 'my draft' })).querySelectorAll('.v12-guided__chip')].map(chip => chip.textContent);
  assert.deepEqual(chips, [TUTOR_COPY.en.guidedCheck]);
  const tsx = read('src/design/v12/tutor/TutorV12.tsx');
  assert.match(tsx, /onClick=\{\(\) => c\.send\(phrases\.hint\)\}/);
  assert.match(tsx, /c\.setPromptText\(c\.promptText\.startsWith\(phrases\.check\) \? c\.promptText : phrases\.check \+ c\.promptText\)/);
  assert.doesNotMatch(read('src/design/v12/tutor/tutorCopy.ts'), /(?:полное решение|full solution|толық шешім)'/i);
});

test('transcript adds day and module dividers from message fields only', () => {
  const items = buildTranscript([
    message('1', 'user', 'a', { timestamp: '2026-12-13T08:00:00.000Z' }),
    message('2', 'ai', 'b', { timestamp: '2026-12-13T08:01:00.000Z' }),
    message('3', 'user', 'c', { module: 'material', timestamp: '2026-12-14T09:00:00.000Z' }),
    message('4', 'ai', 'd', { module: 'material', timestamp: '09:01' }),
  ], 'en', 'Today');
  assert.deepEqual(items.map(item => item.kind), ['day', 'message', 'message', 'day', 'module', 'message', 'message']);
  const doc = render(controller({ messages: [message('1', 'user', 'a'), message('2', 'ai', 'b'), message('3', 'user', 'c', { module: 'patent' })] }));
  assert.deepEqual([...doc.querySelectorAll('.v12-divider--module')].map(divider => divider.textContent), ['Module: PatentCraft']);
});

test('composer names the target module and marks a change from the conversation module', () => {
  const same = render(controller());
  assert.equal(same.querySelector('.v12-composer__target')?.textContent, 'Sends to TUTOR AI');
  assert.equal(same.querySelector('.v12-composer__target--changed'), null);
  const changed = render(controller({ selectedModule: 'engi_legal' }));
  assert.equal(changed.querySelector('.v12-composer__target--changed')?.textContent, 'Sends to EngiLegal');
  assert.match(read('src/design/v12/tutor/TutorV12.tsx'), /document\.getElementById\(`v12-module-\$\{c\.selectedModule\}`\)\?\.focus\(\)/);
  assert.equal(changed.querySelectorAll('[role="radio"][id^="v12-module-"]').length, 5);
});

test('messages are labelled for assistive tech and use the legacy markdown renderer', () => {
  const doc = render(controller());
  assert.equal(doc.querySelector('.v12-msg--user')?.getAttribute('aria-label')?.startsWith('Your message, '), true);
  assert.equal(doc.querySelector('.v12-msg--ai')?.getAttribute('aria-label')?.startsWith('TUTOR AI reply, '), true);
  assert.equal(doc.querySelector('.v12-messages')?.getAttribute('aria-label'), TUTOR_COPY.en.transcriptLabel);
  assert.match(read('src/design/v12/tutor/TutorV12.tsx'), /<ReactMarkdown>\{text\}<\/ReactMarkdown>/);
  assert.doesNotMatch(read('src/design/v12/tutor/TutorV12.tsx'), /remarkPlugins|rehypePlugins|stream/i);
});

test('module-aware welcome: Tutor keeps the hint-first wording, other modules name themselves', () => {
  const tutor = render(controller({ messages: [] }));
  assert.equal(tutor.querySelector('.v12-welcome__body')?.textContent, TUTOR_COPY.en.welcomeBody);
  const legal = render(controller({ messages: [], selectedModule: 'engi_legal' }));
  assert.equal(legal.querySelector('.v12-welcome__body')?.textContent, TUTOR_COPY.en.welcomeModule('EngiLegal'));
  assert.equal(legal.querySelectorAll('.v12-preset').length, 3);
});
