// Test cases for tests/v12-shell.test.ts (JSX needs a .tsx module).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { JSDOM } from 'jsdom';
import { APP_NAVIGATION_GROUPS } from '../../src/components/appNavigation';
import type { DashboardChromeProps } from '../../src/components/applicationChrome';
import type { GamificationState } from '../../src/gamification/gamificationApi';
import { QUESTS } from '../../src/data';
import { ALL_DESTINATION_IDS, MOBILE_LABELS, MOBILE_PRIMARY, TUTOR_MODES, isMobilePrimary, placement, visibleGroups } from '../../src/design/v12/app/routeMap';
import { ShellProvider } from '../../src/design/v12/app/ShellContext';
import { BottomNavV12, HeaderV12, SidebarV12 } from '../../src/design/v12/app/ShellV12';
import { DashboardContentV12, dateLabel } from '../../src/design/v12/dashboard/DashboardV12';
import { buildDashboardModel } from '../../src/design/v12/dashboard/dashboardModel';
import { emptyHistory, type DashboardHistory } from '../../src/design/v11/dashboard/dashboardData';
import { GLOSSARY, POINT } from '../../src/design/v12/glossary';
import { SHOWCASE_COPY } from '../../src/design/v12/showcase/showcaseCopy';

const root = path.resolve('.');
// Line endings normalised: with core.autocrlf the working copy may be CRLF.
const read = (file: string) => readFileSync(path.resolve(root, file), 'utf8').replace(/\r\n/g, '\n');
const dom = (element: React.ReactElement) => new JSDOM(renderToStaticMarkup(element)).window.document;
const shell = (element: React.ReactElement) => dom(<ShellProvider initialTheme="light">{element}</ShellProvider>);
const noop = () => undefined;

/* --------------------------------------------------------------- route map */

test('route map: every registry destination is in the sidebar, More and the command menu', () => {
  const registry = APP_NAVIGATION_GROUPS.flatMap(group => group.items.map(item => item.id));
  assert.deepEqual(ALL_DESTINATION_IDS, registry);
  assert.equal(registry.length, 11);
  for (const id of registry) {
    const where = placement(id);
    assert.ok(where.sidebar && where.moreMenu && where.commandMenu, id);
  }
  for (const id of MOBILE_PRIMARY) assert.ok(registry.includes(id), `mobile tab ${id} is a real destination`);
  assert.deepEqual([...MOBILE_PRIMARY], ['home', 'quests', 'ai']);
  assert.ok(!isMobilePrimary('roadmap'), 'Learning & books lives in More, the sidebar and the command menu');
  assert.ok(isMobilePrimary('ai') && !isMobilePrimary('messages'));
  for (const lang of ['ru', 'kk', 'en'] as const) {
    for (const id of [...MOBILE_PRIMARY, 'more'] as const) assert.ok(MOBILE_LABELS[lang][id], `${lang} ${id}`);
  }
  assert.deepEqual(TUTOR_MODES.map(mode => mode.id), ['tutor', 'material', 'patent', 'engi_legal', 'engi_match']);
});

test('route map: Administration only with sign-in AND the existing showAdmin permission', () => {
  const ids = (a: boolean, s: boolean) => visibleGroups(a, s).flatMap(group => group.items.map(item => item.id));
  assert.ok(!ids(false, true).includes('admin'));
  assert.ok(!ids(true, false).includes('admin'));
  assert.ok(ids(true, true).includes('admin'));
  assert.equal(ids(false, false).length, 10);
  assert.equal(ids(true, true).length, 11);
});

test('route map document lists every destination', () => {
  const doc = read('docs/design/v12-route-map.md');
  for (const id of ALL_DESTINATION_IDS) assert.ok(doc.includes(`| \`${id}\``), id);
});

/* ------------------------------------------------------------------- shell */

test('sidebar renders all authorized destinations with the current page marked', () => {
  const doc = shell(<SidebarV12 activeTab="documents" language="kk" onSelectTab={noop} showAdmin authenticated />);
  const items = [...doc.querySelectorAll('.v12-nav-item')];
  assert.equal(items.length, 11);
  assert.equal(doc.querySelector('.v12-nav-item[aria-current="page"]')?.textContent, 'Құжаттар мен суреттер');
  const guest = shell(<SidebarV12 activeTab="home" language="ru" onSelectTab={noop} showAdmin authenticated={false} />);
  assert.equal(guest.querySelectorAll('.v12-nav-item').length, 10, 'no admin for guests even with showAdmin');
});

test('mobile bar has exactly four tabs: Home · Quests · Tutor · More; More is active on secondary pages', () => {
  const doc = shell(<BottomNavV12 activeTab="messages" onSelectTab={noop} lang="ru" showAdmin={false} authenticated />);
  const items = [...doc.querySelectorAll('.v12-bottom__item')];
  assert.deepEqual(items.map(item => item.textContent), ['Главная', 'Квесты', 'Тьютор', 'Ещё']);
  assert.equal(doc.querySelectorAll('.v12-bottom__item[aria-current="page"]').length, 0);
  assert.equal(items[3].getAttribute('aria-haspopup'), 'dialog');
  assert.ok(items[3].hasAttribute('data-active'));
  for (const lang of ['ru', 'kk', 'en'] as const) {
    const bar = shell(<BottomNavV12 activeTab="home" onSelectTab={noop} lang={lang} showAdmin={false} authenticated />);
    assert.equal(bar.querySelectorAll('.v12-bottom__item').length, 4, lang);
  }
  const onRoadmap = shell(<BottomNavV12 activeTab="roadmap" onSelectTab={noop} lang="en" showAdmin={false} authenticated />);
  assert.ok(onRoadmap.querySelector('.v12-bottom__item[data-active]'), 'Learning & books marks More active');
  // Mobile reachability: 3 tabs + More sheet must cover every destination the user may see.
  const sheet = shell(<BottomNavV12 activeTab="home" onSelectTab={noop} lang="en" showAdmin authenticated />);
  const inMore = [...sheet.querySelectorAll('.v12-more .v12-nav-item')].map(item => item.textContent);
  assert.equal(inMore.length, 11, 'More lists all 11 destinations for an admin');
  assert.ok(inMore.includes('Learning & books'));
  const guestSheet = shell(<BottomNavV12 activeTab="home" onSelectTab={noop} lang="ru" showAdmin authenticated={false} />);
  assert.equal(guestSheet.querySelectorAll('.v12-more .v12-nav-item').length, 10, 'no Administration for guests');
  const onTutor = shell(<BottomNavV12 activeTab="ai" onSelectTab={noop} lang="en" showAdmin={false} authenticated />);
  assert.equal(onTutor.querySelector('.v12-bottom__item[aria-current="page"]')?.textContent, 'Tutor');
  assert.ok(!onTutor.querySelector('.v12-bottom__item[data-active]'));
});

test('header: skip link, location crumb, account state, feedback only when signed in', () => {
  const user = { id: 'u1', username: 'Aigerim' } as DashboardChromeProps['user'];
  const signedIn = shell(<HeaderV12 user={user} lang="ru" onSetLang={noop} activeTab="projects" onSelectTab={noop} onOpenProfile={noop} authenticated onOpenFeedback={noop} />);
  assert.equal(signedIn.querySelector('.v12-header__skip')?.getAttribute('href'), '#v11-main');
  assert.equal(signedIn.querySelector('.v12-header__page')?.textContent, 'Проекты');
  assert.equal(signedIn.querySelector('.v12-header__group')?.textContent, 'Совместная работа');
  assert.ok(signedIn.querySelector('button[aria-label="Отправить бета-отзыв"]'));
  assert.match(signedIn.querySelector('.v12-header__account')?.getAttribute('aria-label') ?? '', /Aigerim/);
  const guest = shell(<HeaderV12 user={user} lang="en" onSetLang={noop} activeTab="home" onSelectTab={noop} onOpenProfile={noop} authenticated={false} onOpenFeedback={noop} />);
  assert.ok(!guest.querySelector('button[aria-label="Send beta feedback"]'));
  assert.equal(guest.querySelector('.v12-header__account')?.getAttribute('aria-label'), 'Sign in');
  const labels = [...signedIn.querySelectorAll('nav')].map(nav => nav.getAttribute('aria-label'));
  assert.equal(new Set(labels).size, labels.length, 'landmark names are unique');
});

/* --------------------------------------------------------------- dashboard */

const ME = 'user-1';
function props(overrides: Partial<DashboardChromeProps> = {}): DashboardChromeProps {
  const account = { profile: { id: ME }, completed_quests: ['first_contact'], progress: { total_xp: 120, level: 2 } } as unknown as DashboardChromeProps['account'];
  return {
    user: { id: ME, username: 'Demo', xp: 120, level: 2, completed_quests: ['first_contact'] } as unknown as DashboardChromeProps['user'],
    lang: 'en', authenticated: true, userId: ME, authLoading: false, account, accountLoading: false,
    gamification: null, gamificationStatus: 'ready', quests: QUESTS,
    betaParticipant: null, betaStatus: 'ready', betaCompleting: false,
    onNavigate: noop, onRequireAuth: noop, onRetryOnboarding: noop, onCompleteOnboarding: noop,
    ...overrides,
  };
}
const gamification: GamificationState = {
  progression: { total_xp: 340, level: 3, xp_into_level: 40, xp_needed_for_next_level: 150, progress_percent: 27 },
  streak: { current: 4, longest: 6, last_active_date: null, timezone: 'Asia/Almaty' },
  daily_quests: [
    { id: 'd1', name: { en: 'Three questions' }, description: { en: 'Ask three' }, xp_reward: 30, cycle_key: '2026-12-16', status: 'in_progress', progress: { current: 2, target: 3 }, completed_at: null },
    { id: 'd2', name: { en: 'Done already' }, description: { en: '' }, xp_reward: 10, cycle_key: '2026-12-16', status: 'completed', progress: { current: 1, target: 1 }, completed_at: '2026-12-16' },
  ],
  weekly_quests: [], achievements: [], skills: [],
  quest_chains: [{ slug: 'c', name: { en: 'First steps' }, description: { en: 'Start' }, steps: [{ id: 's1', fact: 'profile_complete', name: { en: 'Profile' } }, { id: 's2', fact: 'ai_questions', name: { en: 'Ask' } }], xp_reward: 50, completed_steps: 1, completed_at: null, next_step: { id: 's2', fact: 'ai_questions', name: { en: 'Ask' } } }],
};
const ready = (chats = 3): DashboardHistory => ({
  ownerId: ME, status: 'ready', attempt: 'My attempt text', previewStatus: 'ready',
  chats: Array.from({ length: chats }, (_, i) => ({ id: `c${i}`, title: `Chat ${i}`, module: i ? 'material' : 'tutor', createdAt: '2026-12-1' + i + 'T00:00:00Z', updatedAt: '2026-12-1' + i + 'T00:00:00Z' })),
});

test('dashboard model never shows another account or unready gamification', () => {
  const foreign = props({ account: { ...props().account!, profile: { id: 'someone-else' } } as DashboardChromeProps['account'] });
  assert.equal(buildDashboardModel(foreign, ready()).progress.kind, 'account-error');
  const loading = buildDashboardModel(props({ gamificationStatus: 'idle' }), ready());
  assert.equal(loading.progress.kind, 'loading');
  const failed = buildDashboardModel(props({ gamification, gamificationStatus: 'error' }), ready());
  assert.ok(failed.progress.kind === 'ready' && failed.progress.gamificationError && failed.progress.levelProgress === undefined, 'stale gamification is not used');
  assert.equal(buildDashboardModel(props({ authenticated: false, userId: null }), emptyHistory(null)).progress.kind, 'guest');
});

test('dashboard model uses real gamification: in-progress quests, chain next step, level progress', () => {
  const model = buildDashboardModel(props({ gamification }), ready());
  assert.deepEqual(model.activeQuests.map(quest => quest.id), ['d1']);
  assert.equal(model.nextDestination, 'ai');
  assert.ok(model.progress.kind === 'ready' && model.progress.xp === 340 && model.progress.levelProgress?.needed === 150 && model.progress.streak === 4);
  assert.ok(!model.catalogQuests.some(quest => quest.id === 'first_contact'), 'completed catalog quests are excluded');
  assert.equal(model.current?.id, 'c0');
  assert.deepEqual(model.recent.map(chat => chat.id), ['c1', 'c2']);
});

test('dashboard renders returning, guest, loading and error states honestly', () => {
  const view = (p: DashboardChromeProps, history: DashboardHistory) => dom(<DashboardContentV12 {...p} history={history} retryHistory={noop} onResume={noop} />);

  const returning = view(props({ gamification }), ready());
  assert.equal(returning.querySelectorAll('h1').length, 1);
  assert.match(returning.body.textContent ?? '', /My attempt text/);
  assert.match(returning.body.textContent ?? '', /Resume work/);
  assert.equal(returning.querySelectorAll('#v12-dash-recent .v12-list-row').length, 2);
  assert.ok(returning.querySelector('.v12-progress--reward [role=progressbar][aria-valuenow="40"]'));

  const guest = view(props({ authenticated: false, userId: null, account: null }), emptyHistory(null));
  const guestText = guest.body.textContent ?? '';
  assert.match(guestText, /Sign in or create an account/);
  assert.doesNotMatch(guestText, /340|Total XP/, 'no account numbers for guests');

  const loading = view(props({ accountLoading: true }), { ...emptyHistory(ME), status: 'loading' });
  assert.ok(loading.querySelector('[aria-busy="true"]'));
  assert.ok(loading.querySelector('[role=status]'));

  const failed = view(props(), { ...emptyHistory(ME), status: 'error' });
  assert.ok(failed.querySelector('[role=alert]'));
  assert.match(failed.body.textContent ?? '', /Could not load saved conversations/);
  assert.match(failed.body.textContent ?? '', /Retry/);
});

test('Kazakh dates are spelled out (Chrome has no Intl month names for kk)', () => {
  assert.equal(dateLabel('2026-12-13T08:00:00Z', 'kk'), '13 жел.');
  assert.doesNotMatch(dateLabel('2026-03-02T08:00:00Z', 'kk'), /М\d/);
  assert.equal(dateLabel('not a date', 'ru'), '');
});

/* ------------------------------------------------------------ owner review */

test('touch: coarse pointers raise every control token and non-token control to 44 px', () => {
  const base = read('src/design/v12/base.css');
  const coarse = base.slice(base.indexOf('@media (pointer: coarse)'));
  for (const token of ['--v12-control-sm: 44px', '--v12-control-md: 44px', '--v12-control-lg: 48px']) assert.ok(coarse.includes(token), token);
  const css = read('src/design/v12/components.css');
  const start = css.indexOf('Touch (coarse)');
  assert.ok(start > 0, 'touch section present');
  const block = css.slice(start, css.indexOf('\n}\n', start) + 2);
  for (const selector of ['.v12-tab {', '.v12-segmented .v12-segment', '.v12-breadcrumbs__item :is(a, button)', '.v12-toast__action', '.v12-menu__item', '.v12-nav-item', 'button.v12-steps__button', '.v12-error-state__details summary']) {
    assert.ok(block.includes(selector), selector);
  }
  assert.match(block, /\.v12-breadcrumbs__item :is\(a, button\) \{[^}]*min-width: var\(--v12-target-min\)/);
});

test('diagram labels compensate for the rendered scale (>= 12 px down to 320 px wide)', () => {
  assert.match(read('src/design/v12/learning.css'), /\.v12-diagram text \{ font-size: max\(var\(--_fs, 15px\), calc\(12\.5px \/ var\(--v12-diagram-scale, 1\)\)\); \}/);
  const source = read('src/design/v12/ui/Diagram.tsx');
  assert.match(source, /ResizeObserver/);
  assert.match(source, /--v12-diagram-scale/);
});

test('glossary: one term per concept, Latin A/B, no superseded Kazakh/Russian synonyms', () => {
  assert.equal(POINT.A, 'A');
  assert.equal(POINT.B, 'B');
  assert.equal(GLOSSARY.kk.rollerSupport, 'жылжымалы тірек');
  assert.equal(GLOSSARY.kk.pinSupport, 'топсалы тірек');
  for (const lang of ['ru', 'kk', 'en'] as const) {
    const copy = SHOWCASE_COPY[lang];
    assert.equal(copy.units.force, GLOSSARY[lang].units.force);
    assert.equal(copy.units.length, GLOSSARY[lang].units.length);
    const text = JSON.stringify(copy);
    assert.doesNotMatch(text, /домалақ|[Кк]аток|катков|[Hh]inge /, `${lang} uses a superseded synonym`);
    // Cyrillic А/В next to support/point vocabulary would be a mistyped point label (Russian "В" as a preposition is fine).
    const cyrillicLabel = /(опор[аеуы]?|от|относительно|точк[аеиу]|тірег\S*|нүкте\S*)\s[АВ](?![а-яәғқңөұүһі])|(?<![а-яәғқңөұүһіА-Я])[АВ]\s(топс|жылжы|тіре|нүкте|-дан|-дағы)/u;
    assert.doesNotMatch(text, cyrillicLabel, `${lang} uses a Cyrillic А/В as a point label`);
    assert.match(text, /опор[уы]? A|A топсалы|pin support at A|Pin support A/u, `${lang} uses Latin A for the support label`);
    assert.ok(copy.learning.primitives.pinned.toLocaleLowerCase().includes(GLOSSARY[lang].pinSupport.toLocaleLowerCase()));
    assert.ok(copy.learning.primitives.roller.toLocaleLowerCase().includes(GLOSSARY[lang].rollerSupport.toLocaleLowerCase()));
  }
  assert.match(SHOWCASE_COPY.kk.learning.problemBody, /жылжымалы тірегіне/);
});

test('Tutor hints trigger stays reachable on mobile (sticky)', () => {
  const css = read('src/design/v12/showcase/showcase.css');
  assert.match(css, /@media \(max-width: 1023px\) \{\s*\.sc-hints-trigger \{\s*position: sticky;/);
});

/* --------------------------------------------------------------- isolation */

test('V12 app preview is DEV-only and unreachable from the production entry', () => {
  const html = read('v12-app-preview.html');
  assert.match(html, /src="\/src\/design\/v12\/app\/preview\.tsx"/);
  assert.match(html, /noindex,nofollow/);
  const preview = read('src/design/v12/app/preview.tsx');
  assert.match(preview, /import\.meta\.env\.DEV/);
  assert.match(preview, /localhost/);
  assert.doesNotMatch(read('index.html'), /v12/);
  // The production entry reaches V12 only through one flag-gated dynamic import of the production
  // V12 entry, never the preview, the chrome module directly or any fixture.
  const main = read('src/main.tsx');
  assert.equal((main.match(/design\/v12/g) ?? []).length, 1);
  assert.match(main, /if \(uiMode === 'v12'\) \{\s*\/\/[^\n]*\n\s*\/\/[^\n]*\n\s*import\('\.\/design\/v12\/app\/v12Entry'\)/);
  assert.doesNotMatch(main, /preview|ApplicationChromeV12|Fixtures/);
  for (const [, specifier] of read('src/design/v12/app/v12Entry.tsx').matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)) {
    assert.doesNotMatch(specifier, /preview|qaFixtures|v12Fixtures|showcase/, specifier);
  }
  assert.doesNotMatch(preview, /localStorage\.setItem/, 'URL theme is not persisted');
});

test('Dialog is driven by its open prop: Escape, close button and backdrop request close synchronously', () => {
  // Regression: the native "close" event can arrive late on a busy page; relying on it
  // left the More sheet in a stale "open" state so the next tap did nothing.
  const source = read('src/design/v12/ui/Dialog.tsx');
  assert.match(source, /onCancel=\{event => \{\s*\/\/[^\n]*\n\s*event\.preventDefault\(\);\s*requestClose\(\);/);
  assert.match(source, /if \(dismissOnBackdrop && event\.target === event\.currentTarget\) requestClose\(\);/);
  assert.match(source, /onClick=\{requestClose\}/);
  assert.doesNotMatch(source, /ref\.current\?\.close\(\)|currentTarget\.close\(\)/, 'no direct native close from UI events');
  assert.match(source, /if \(!dialog\.open && openRef\.current\) onCloseRef\.current\(\);/, 'close event is only a fallback');
});
