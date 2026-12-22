// Test cases for tests/v12-profile.test.ts (Phase 8).
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { JSDOM } from 'jsdom';
import type { LeaderboardController, ProfileController } from '../../src/components/profileController';
import type { GamificationState } from '../../src/gamification/gamificationApi';
import type { CanonicalUser, Language, PublicProfile, UserProfile } from '../../src/types';
import { ProfileTab } from '../../src/components/ProfileTab';
import { LeaderboardTab } from '../../src/components/LeaderboardTab';
import { ProfileV12 } from '../../src/design/v12/profile/ProfileV12';
import { LeaderboardV12 } from '../../src/design/v12/profile/LeaderboardV12';
import { PROFILE_V12_COPY } from '../../src/design/v12/profile/profileCopy';
import { TRANSLATIONS } from '../../src/data';

const read = (file: string) => readFileSync(path.resolve(file), 'utf8').replace(/\r\n/g, '\n');
const sha = (text: string) => createHash('sha256').update(text).digest('hex');
const noop = () => undefined;
const dom = (element: React.ReactElement) => new JSDOM(renderToStaticMarkup(element)).window.document;
const tax = (id: string, en: string) => ({ id, slug: id, label_ru: `ru-${en}`, label_kk: `kk-${en}`, label_en: en });

const publicProfile: PublicProfile = {
  id: 'me', username: 'engineer', display_name: 'Engineer One', avatar_url: null, university_name: 'Engineering University',
  primary_discipline: tax('d1', 'Mechanical engineering'), bio: 'Builds machines.', portfolio_url: 'https://example.com/portfolio', available_for_projects: true,
  skills: [{ ...tax('s1', 'CAD'), proficiency: null }], tools: [{ ...tax('t1', 'ANSYS'), proficiency: null }], interests: [], languages: [{ language_code: 'ru', proficiency: null }],
};
const account: CanonicalUser = {
  profile: { ...publicProfile, primary_discipline_id: 'd1', profile_visibility: 'authenticated', portfolio_visibility: 'private', created_at: '2026-08-23T00:00:00.000Z', updated_at: '2026-08-23T00:00:00.000Z' },
  private_settings: { preferred_lang: 'en', allow_project_invitations: true, allow_direct_messages: true, created_at: '2026-08-23T00:00:00.000Z', updated_at: '2026-08-23T00:00:00.000Z' },
  progress: { total_xp: 340, level: 3, streak_days: 2, longest_streak: 6, requests_count: 14, material_count: 2, patent_count: 1, modules_used: ['tutor', 'material'] },
  completed_quests: ['first_contact'],
};
const gamification: GamificationState = {
  progression: { total_xp: 340, level: 3, xp_into_level: 40, xp_needed_for_next_level: 150, progress_percent: 27 },
  streak: { current: 2, longest: 6, last_active_date: '2026-12-16', timezone: 'Asia/Almaty' },
  daily_quests: [], weekly_quests: [],
  achievements: [
    { slug: 'locked', category: 'learning', name: { en: 'Seven-day streak' }, description: { en: 'Seven days.' }, xp_reward: 50, earned_at: null },
    { slug: 'earned', category: 'learning', name: { en: 'First question' }, description: { en: 'Asked.' }, xp_reward: 20, earned_at: '2026-12-02T09:00:00.000Z' },
  ],
  skills: [{ skill_id: 'k1', slug: 'statics', name: { en: 'Statics' }, skill_xp: 120 }],
  quest_chains: [{ slug: 'chain', name: { en: 'Chain on Home' }, description: { en: '' }, steps: [], xp_reward: 10, completed_steps: 0, completed_at: null, next_step: null }],
};
const user: UserProfile = { id: 'me', username: 'engineer', xp: 340, level: 3, streak: 2, completed_quests: [], achievements: [], requests_count: 14, material_count: 2, patent_count: 1, modules_used: [], preferred_lang: 'en' };

/** The real controller of ProfileTab (legacy copy and handlers), captured during a static render. */
function base(lang: Language, overrides: Partial<{ authenticated: boolean; loading: boolean; account: CanonicalUser | null }> = {}): ProfileController {
  let captured: ProfileController | undefined;
  renderToStaticMarkup(<ProfileTab account={'account' in overrides ? overrides.account! : account} authenticated={overrides.authenticated ?? true} loading={overrides.loading ?? false} lang={lang}
    onRequireAuth={noop} onAccountChange={noop} onSignOut={async () => undefined} renderV12={c => { captured = c; return null; }} />);
  return captured!;
}
const page = (c: ProfileController, g: GamificationState | null = gamification, status: 'idle' | 'loading' | 'ready' | 'error' = 'ready', section: 'profile' | 'stats' = 'profile') =>
  <ProfileV12 controller={c} gamification={g} gamificationStatus={status} onNavigate={noop} initialSection={section} />;

/* ----------------------------------------------------- legacy preservation */

test('legacy Profile, Leaderboard and ProfileStats markup is byte-identical; renderV12 runs after every hook', () => {
  const profile = read('src/components/ProfileTab.tsx');
  const states = profile.indexOf('  if (!authenticated) {\n    return (\n      <section className="rounded-3xl');
  const main = profile.indexOf('  return (\n    <section className="space-y-5 animate-fade-in">');
  assert.equal(sha(profile.slice(states, main)), 'cdce9a032be37c14f738ffe49550fc782f8c4bd9835af3a5302979df6ca4c496', 'guest / loading / error blocks');
  assert.equal(sha(profile.slice(main)), '6356e72746c979fb77c06aa732f236b72e750db368c6d66acda4c87fecd0ef2b', 'owner + discover block');
  const branch = profile.indexOf('  if (renderV12) {');
  for (const hook of ['useState(', 'useEffect(', 'useMemo(', 'useRef(']) assert.ok(profile.lastIndexOf(hook) < branch, `${hook} before renderV12`);
  assert.ok(profile.indexOf('  const saveProfile = async') < branch && branch < states, 'handlers (moved unchanged) precede the branch and the legacy states');
  const leaderboard = read('src/components/LeaderboardTab.tsx');
  // Hash updated in V12 integration phase 1: the legacy leaderboard carries the demo-data correction
  // (no champion, national title or visitor rank). Its content is guarded by leaderboard-demo-integrity.
  assert.equal(sha(leaderboard.slice(leaderboard.indexOf('  return (\n    <section className="eq-legacy-page eq-leaderboard'))), '3893974cf66d956c5285aa72b2e1aef8046851e3a1d8a9c4f9c8cd09344d4e5d');
  assert.equal(sha(read('src/components/ProfileStats.tsx')), '926fd87f4124f076d0cbfb43ea1a9e685e3b0a10d9313b448c3ae3da693c6e60', 'ProfileStats untouched');
  // Without renderV12 production renders the legacy components.
  assert.ok(dom(<ProfileTab account={account} authenticated loading={false} lang="ru" onRequireAuth={noop} onAccountChange={noop} onSignOut={async () => undefined} />).querySelector('section.space-y-5'));
  assert.ok(dom(<LeaderboardTab user={user} lang="ru" />).querySelector('.eq-leaderboard'));
});

test('App wires Profile and Leaderboard only through DEV chrome slots and passes the authenticated gamification state', () => {
  const app = read('src/App.tsx');
  assert.match(app, /const ProfilePage = v11Chrome\?\.Profile;/);
  assert.match(app, /const LeaderboardPage = v11Chrome\?\.Leaderboard;/);
  assert.match(app, /renderV12: \(controller: ProfileController\) => <ProfilePage controller=\{controller\} gamification=\{gamification\} gamificationStatus=\{gamificationStatus\}/);
  assert.match(app, /renderV12: \(controller: LeaderboardController\) => <LeaderboardPage controller=\{controller\} authenticated=\{Boolean\(auth\.user\)\}/);
  assert.match(app, /!\(LeaderboardPage && activeTab === 'leaderboard'\) && (?:!\(AdminGateView && activeTab === 'admin'\) && )?\(/, 'legacy stats strip hidden only on the V12 leaderboard');
  const chrome = read('src/design/v12/app/ApplicationChromeV12.tsx');
  assert.match(chrome, /Profile: ProfileV12,/);
  assert.match(chrome, /Leaderboard: LeaderboardV12,/);
});

/* --------------------------------------------------------------- states */

test('guest, loading and error states (no account data for guests)', () => {
  const guest = dom(page(base('ru', { authenticated: false, account: null })));
  assert.match(guest.body.textContent ?? '', new RegExp(PROFILE_V12_COPY.ru.guestTitle));
  assert.equal(guest.querySelector('.v12-profile__guest button')?.textContent, PROFILE_V12_COPY.ru.signIn);
  assert.equal(guest.querySelector('[role="tab"]'), null);
  const loading = dom(page(base('en', { loading: true })));
  assert.equal(loading.querySelector('[role="status"]')?.getAttribute('aria-label'), PROFILE_V12_COPY.en.loading);
  const failed = dom(page(base('kk', { account: null })));
  assert.equal(failed.querySelector('[role="alert"]')?.textContent, PROFILE_V12_COPY.kk.loadFailed);
});

test('owner profile shows only existing fields, settings state and the real completion steps', () => {
  const c = base('en');
  const doc = dom(page(c));
  assert.deepEqual([...doc.querySelectorAll('[role="tab"]')].map(tab => tab.textContent), ['Profile', 'Statistics', 'Find engineers']);
  assert.equal(doc.querySelector('#v12-profile-identity')?.textContent, 'Engineer One');
  assert.match(doc.querySelector('.v12-profile__summary')?.textContent ?? '', /Level 3 · 340 XP/);
  const facts = doc.querySelector('.v12-profile__facts')?.textContent ?? '';
  for (const value of ['Engineering University', 'Mechanical engineering', c.labels.authenticated, c.labels.private]) assert.ok(facts.includes(value), value);
  assert.equal(doc.querySelector('.v12-profile__portfolio')?.getAttribute('href'), 'https://example.com/portfolio');
  const switches = [...doc.querySelectorAll('input[role="switch"]')] as HTMLInputElement[];
  assert.deepEqual(switches.map(input => input.hasAttribute('checked')), [true, true]);
  assert.equal(doc.querySelectorAll('.v12-profile__steps li').length, c.completionSteps.length);
  assert.equal(doc.querySelector('.v12-profile__signout')?.textContent, c.copy.signOut);
  // No invented account features.
  assert.doesNotMatch(doc.body.textContent ?? '', /password|delete account|email|notification|upload/i);
});

test('edit form mirrors the legacy fields, limits and validation', () => {
  const c = { ...base('en'), editing: true, usernameError: 'bad', avatarError: '', portfolioError: '' };
  const doc = dom(page(c));
  const form = doc.querySelector('.v12-profile__edit form')!;
  const limits = [...form.querySelectorAll('input[maxlength], textarea[maxlength]')].map(el => el.getAttribute('maxlength'));
  assert.deepEqual(limits, ['50', '100', '2048', '200', '2048', '2000']);
  assert.equal(form.querySelectorAll('select').length, 3, 'discipline + two visibility selects');
  assert.equal(form.querySelector('input[aria-invalid="true"]')?.getAttribute('autocomplete'), 'username');
  assert.equal((form.querySelector('button[type="submit"]') as HTMLButtonElement).hasAttribute('disabled'), true, 'invalid or clean form cannot be saved');
  assert.match(form.textContent ?? '', /0 \/ 2000|\d+ \/ 2000/);
});

test('statistics use the authenticated server state only (level, streak, achievements, skills, counters)', () => {
  const doc = dom(page(base('en'), gamification, 'ready', 'stats'));
  const stats = doc.getElementById('v12-profile-panel-stats')!;
  const bar = stats.querySelector('[role="progressbar"]')!;
  assert.equal(bar.getAttribute('aria-valuenow'), '40');
  assert.equal(bar.getAttribute('aria-valuemax'), '150');
  assert.equal(bar.getAttribute('aria-label'), PROFILE_V12_COPY.en.nextLevel(4));
  assert.match(stats.querySelector('.v12-stats__streak')?.textContent ?? '', /2 days.*6 days/);
  const achievements = [...stats.querySelectorAll('.v12-stats__achievements li')];
  assert.deepEqual(achievements.map(li => li.className), ['is-earned', 'is-locked'], 'earned first, locked stays locked');
  assert.match(achievements[1].textContent ?? '', /Not earned yet/);
  assert.match(stats.textContent ?? '', /1 of 2 earned/);
  assert.match(stats.querySelector('.v12-stats__skills')?.textContent ?? '', /Statics120 XP/);
  const tiles = [...stats.querySelectorAll('.v12-stats__tiles dd')].map(dd => dd.textContent);
  assert.deepEqual(tiles.slice(0, 4), ['14', '2', '1', '1']);
  assert.doesNotMatch(stats.textContent ?? '', /Chain on Home/, 'quest chains stay on the Dashboard');
  const failed = dom(page(base('en'), null, 'error', 'stats')).getElementById('v12-profile-panel-stats')!;
  assert.equal(failed.querySelector('[role="alert"]')?.textContent, PROFILE_V12_COPY.en.statsError);
  assert.equal(failed.querySelector('.v12-stats__achievements'), null, 'nothing fabricated when the state is missing');
  const empty = dom(page(base('en'), { ...gamification, achievements: [], skills: [] }, 'ready', 'stats')).getElementById('v12-profile-panel-stats')!;
  assert.match(empty.textContent ?? '', new RegExp(PROFILE_V12_COPY.en.noAchievements));
});

/* ------------------------------------------------------------ leaderboard */

function leaderboardBase(lang: Language): LeaderboardController {
  let captured: LeaderboardController | undefined;
  renderToStaticMarkup(<LeaderboardTab user={user} lang={lang} renderV12={c => { captured = c; return null; }} />);
  return captured!;
}

for (const lang of ['ru', 'kk', 'en'] as Language[]) {
  test(`leaderboard discloses demo rows and keeps the real account unranked (${lang})`, () => {
    const c = leaderboardBase(lang);
    const t = PROFILE_V12_COPY[lang];
    const doc = dom(<LeaderboardV12 controller={c} authenticated onRequireAuth={noop} />);
    const legacy = dom(<LeaderboardTab user={user} lang={lang} />);
    const legacyNames = [...legacy.querySelectorAll('.eq-leaderboard-row:not(.is-current) .eq-leaderboard-row__identity strong')].map(el => el.textContent);
    assert.deepEqual([...doc.querySelectorAll('.v12-leaderboard__who-name')].map(el => el.textContent), legacyNames, 'same demo rows as legacy');
    assert.ok(doc.body.textContent?.includes(TRANSLATIONS[lang].leaderboardDemoNotice));
    assert.equal(doc.querySelector('caption')?.textContent, t.demoCaption);
    assert.equal(doc.querySelectorAll('.v12-leaderboard__tag').length, legacyNames.length, 'every demo row is tagged');
    assert.doesNotMatch(doc.body.textContent ?? '', new RegExp(TRANSLATIONS[lang].champion));
    const mine = doc.querySelector('.v12-leaderboard__mine')!;
    assert.match(mine.textContent ?? '', new RegExp(TRANSLATIONS[lang].leaderboardUnranked));
    assert.match(mine.textContent ?? '', /340/);
    const guest = dom(<LeaderboardV12 controller={{ ...c, user: { ...user, xp: 0, level: 1, streak: 0 } }} authenticated={false} onRequireAuth={noop} />);
    assert.match(guest.querySelector('.v12-leaderboard__mine')?.textContent ?? '', new RegExp(t.lbGuest));
    assert.equal(guest.querySelector('.v12-leaderboard__stats'), null, 'no guest zeros presented as account data');
  });
}

/* ------------------------------------------------ interactive (real owner) */

async function mount(element: React.ReactElement, stub: (url: string, init?: RequestInit) => Promise<Response>) {
  const window = new JSDOM('<html><body><div id="root"></div></body></html>', { url: 'http://localhost/' }).window;
  const saved = new Map<string, PropertyDescriptor | undefined>();
  const globals: Record<string, unknown> = { window, document: window.document, HTMLElement: window.HTMLElement, Node: window.Node, IS_REACT_ACT_ENVIRONMENT: true, fetch: (url: string, init?: RequestInit) => stub(String(url), init) };
  for (const [key, value] of Object.entries(globals)) { saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key)); Object.defineProperty(globalThis, key, { configurable: true, writable: true, value }); }
  Object.assign(window.HTMLElement.prototype, { attachEvent() {}, detachEvent() {} });
  const root = createRoot(window.document.getElementById('root')!);
  const render = async (next: React.ReactElement) => act(async () => root.render(next));
  await render(element);
  const settle = async () => { for (let i = 0; i < 6; i++) await act(async () => { await new Promise(resolve => setTimeout(resolve, 0)); }); };
  await settle();
  const cleanup = async () => {
    await act(async () => root.unmount());
    window.close();
    for (const [key, descriptor] of saved) { if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete (globalThis as Record<string, unknown>)[key]; }
  };
  return { doc: window.document, window, settle, cleanup, render };
}
const json = (payload: unknown, status = 200) => new Response(JSON.stringify(payload), { status, headers: { 'Content-Type': 'application/json' } });
type Call = { method: string; url: string; body?: unknown };
const record = (calls: Call[], url: string, init?: RequestInit) => { const method = init?.method ?? 'GET'; calls.push({ method, url, body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined }); return method; };
const taxonomies = { disciplines: [tax('d1', 'Mechanical engineering')], skills: [tax('s1', 'CAD')], tools: [tax('t1', 'ANSYS')], interests: [] };

function server(calls: Call[], options: { taken?: boolean } = {}) {
  return async (url: string, init?: RequestInit) => {
    const method = record(calls, url, init);
    if (url === '/api/profile-taxonomies') return json(taxonomies);
    if (url === '/api/me/profile' && method === 'PATCH') return options.taken ? json({ error: { code: 'username_taken', message: 'x' } }, 409) : json({});
    if (url === '/api/me/profile-settings' && method === 'PATCH') return json({});
    if (url === '/api/me') return json(account);
    if (url.startsWith('/api/profiles?')) return json({ profiles: [{ ...publicProfile, id: 'p2', display_name: 'Arman' }], next_cursor: null });
    if (url === '/api/profiles/p2') return json({ error: { code: 'not_found', message: 'x' } }, 404);
    return json({}, 404);
  };
}

test('V12 save goes through the original saveProfile (same PATCH body, refetch, onAccountChange)', async () => {
  const calls: Call[] = [];
  let latest: ProfileController | null = null;
  let changed = 0;
  const view = await mount(<ProfileTab account={account} authenticated loading={false} lang="en" onRequireAuth={noop} onAccountChange={() => { changed += 1; }} onSignOut={async () => undefined}
    renderV12={c => { latest = c; return page(c); }} />, server(calls));
  try {
    await act(async () => (view.doc.querySelector('.v12-profile__identity .v12-button') as HTMLButtonElement).click());
    assert.ok(view.doc.querySelector('.v12-profile__edit form'));
    await act(async () => latest!.setForm(form => ({ ...form, bio: '  New bio  ', display_name: '' })));
    await act(async () => (view.doc.querySelector('.v12-profile__edit button[type="submit"]') as HTMLButtonElement).click());
    await view.settle();
    const patch = calls.find(call => call.method === 'PATCH');
    assert.equal(patch?.url, '/api/me/profile');
    assert.deepEqual(patch?.body, {
      username: 'engineer', display_name: null, avatar_url: null, university_name: 'Engineering University', primary_discipline_id: 'd1', bio: 'New bio',
      portfolio_url: 'https://example.com/portfolio', profile_visibility: 'authenticated', portfolio_visibility: 'private', available_for_projects: true,
      skills: [{ id: 's1' }], tools: [{ id: 't1' }], interests: [], languages: [{ language_code: 'ru' }],
    });
    assert.ok(calls.some(call => call.method === 'GET' && call.url === '/api/me'), 'authoritative refetch');
    assert.equal(changed, 1);
    assert.equal(view.doc.querySelector('.v12-profile__notice')?.textContent, latest!.labels.profileSaved);
    assert.equal(view.doc.querySelector('.v12-profile__edit'), null, 'form closes after saving');
  } finally { await view.cleanup(); }
});

test('taken username keeps the form open with the legacy error; Cancel restores the saved values', async () => {
  const calls: Call[] = [];
  let latest: ProfileController | null = null;
  const view = await mount(<ProfileTab account={account} authenticated loading={false} lang="ru" onRequireAuth={noop} onAccountChange={noop} onSignOut={async () => undefined}
    renderV12={c => { latest = c; return page(c); }} />, server(calls, { taken: true }));
  try {
    await act(async () => latest!.startEditing());
    await act(async () => latest!.setForm(form => ({ ...form, username: 'taken' })));
    await act(async () => (view.doc.querySelector('.v12-profile__edit button[type="submit"]') as HTMLButtonElement).click());
    await view.settle();
    assert.equal(view.doc.querySelector('.v12-profile__notice')?.textContent, 'Это имя пользователя уже занято.');
    assert.ok(view.doc.querySelector('.v12-profile__edit form'));
    const cancel = [...view.doc.querySelectorAll('.v12-profile__buttons button')].find(button => button.textContent === latest!.copy.cancel) as HTMLButtonElement;
    await act(async () => cancel.click());
    assert.equal(latest!.form.username, 'engineer');
    assert.equal(latest!.editing, false);
  } finally { await view.cleanup(); }
});

test('settings switches, search, private profile and sign-out use the original handlers', async () => {
  const calls: Call[] = [];
  let signOuts = 0;
  const view = await mount(<ProfileTab account={account} authenticated loading={false} lang="en" onRequireAuth={noop} onAccountChange={noop} onSignOut={async () => { signOuts += 1; }}
    renderV12={c => page(c)} />, server(calls));
  try {
    await act(async () => (view.doc.querySelectorAll('input[role="switch"]')[1] as HTMLInputElement).click());
    await view.settle();
    const settings = calls.find(call => call.method === 'PATCH');
    assert.deepEqual(settings, { method: 'PATCH', url: '/api/me/profile-settings', body: { allow_direct_messages: false } });
    await act(async () => (view.doc.getElementById('v12-profile-tab-discover') as HTMLButtonElement).click());
    await act(async () => (view.doc.querySelector('.v12-discover__form button[type="submit"]') as HTMLButtonElement).click());
    await view.settle();
    assert.ok(calls.some(call => call.url === '/api/profiles?limit=12'), 'same search request as legacy');
    await act(async () => (view.doc.querySelector('.v12-person__open') as HTMLButtonElement).click());
    await view.settle();
    assert.equal(view.doc.querySelector('.v12-profile__notice')?.textContent, 'This profile is unavailable or hidden by its privacy settings.');
    await act(async () => (view.doc.getElementById('v12-profile-tab-profile') as HTMLButtonElement).click());
    await act(async () => (view.doc.querySelector('.v12-profile__signout') as HTMLButtonElement).click());
    await view.settle();
    assert.equal(signOuts, 1);
  } finally { await view.cleanup(); }
});

/* ---------------------------------------------------------------- copy, CSS */

test('RU/KK/EN copy parity, production CSS exclusions, localhost-only fixture, tokens only', () => {
  const keys = Object.keys(PROFILE_V12_COPY.en).sort();
  for (const lang of ['ru', 'kk'] as Language[]) assert.deepEqual(Object.keys(PROFILE_V12_COPY[lang]).sort(), keys);
  const css = read('src/index.css');
  for (const file of ['../tests/v12-profile.test.ts', '../tests/fixtures/v12-profile.cases.tsx', '../docs/design/v12-profile-inventory.md', '../docs/design/v12-phase8.md', './components/profileController.ts']) assert.ok(css.includes(`@source not "${file}";`), file);
  const fixtures = read('src/design/v12/app/v12Fixtures.ts');
  assert.match(fixtures.slice(fixtures.indexOf('export function installProfileFixture')), /if \(!import\.meta\.env\.DEV \|\| !\['localhost', '127\.0\.0\.1', '\[::1\]'\]\.includes\(location\.hostname\)\) throw/);
  assert.doesNotMatch(read('src/design/v12/profile/profile.css').replace(/\/\*[\s\S]*?\*\//g, ''), /#[0-9a-f]{3,8}\b|rgba?\(/i);
});
