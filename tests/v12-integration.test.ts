// V12 integration phase 1: feature flag, lazy loading, CSP previews, leaderboard honesty in V12,
// and production compatibility (Vite, Render). Local files and mocks only.
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { resolveUiMode, resolveUiRollout, UI_PREFERENCE_KEY } from '../src/uiMode';
import { LeaderboardTab } from '../src/components/LeaderboardTab';
import { LeaderboardV12 } from '../src/design/v12/profile/LeaderboardV12';
import { TRANSLATIONS } from '../src/data';
import type { UserProfile } from '../src/types';

const read = (file: string) => readFileSync(path.resolve(file), 'utf8');

function memoryStore(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial));
  return { data, getItem: (key: string) => data.get(key) ?? null, setItem: (key: string, value: string) => { data.set(key, value); } };
}

test('UI rollout fails closed to legacy for missing or unknown values', () => {
  for (const value of [undefined, null, '', 'LEGACY', 'yes', 'true', 'v13', 42]) assert.equal(resolveUiRollout(value), 'legacy', String(value));
  assert.equal(resolveUiRollout(' V12 '), 'v12');
  assert.equal(resolveUiRollout('optin'), 'optin');
});

test('legacy rollout is a kill switch: URL and stored preferences cannot enable V12', () => {
  const store = memoryStore({ [UI_PREFERENCE_KEY]: 'v12' });
  assert.equal(resolveUiMode('legacy', '?ui=v12', store), 'legacy');
  assert.equal(resolveUiMode('legacy', '', store), 'legacy');
  assert.equal(store.data.get(UI_PREFERENCE_KEY), 'v12', 'legacy mode does not even write preferences');
});

test('opt-in rollout: legacy by default, ?ui=v12 opts in and is remembered, ?ui=legacy opts out', () => {
  const store = memoryStore();
  assert.equal(resolveUiMode('optin', '?lang=kk', store), 'legacy');
  assert.equal(resolveUiMode('optin', '?ui=v12&lang=en', store), 'v12');
  assert.equal(store.data.get(UI_PREFERENCE_KEY), 'v12');
  assert.equal(resolveUiMode('optin', '', store), 'v12', 'remembered on the device');
  assert.equal(resolveUiMode('optin', '?ui=legacy', store), 'legacy');
  assert.equal(resolveUiMode('optin', '', store), 'legacy');
  assert.equal(resolveUiMode('optin', '?ui=bogus', memoryStore()), 'legacy', 'invalid values are ignored');
});

test('V12 rollout: V12 by default with a per-user legacy fallback; storage failures are harmless', () => {
  assert.equal(resolveUiMode('v12', '', memoryStore()), 'v12');
  assert.equal(resolveUiMode('v12', '?ui=legacy', memoryStore()), 'legacy');
  const broken = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
  assert.equal(resolveUiMode('v12', '?ui=legacy', broken), 'legacy');
  assert.equal(resolveUiMode('v12', '', broken), 'v12');
  assert.equal(resolveUiMode('optin', '', undefined), 'legacy');
});

test('the entry renders legacy by default, loads V12 lazily, and falls back to legacy if V12 fails to load', () => {
  const main = read('src/main.tsx');
  assert.match(main, /resolveUiMode\(\s*resolveUiRollout\(import\.meta\.env\?\.VITE_UI_MODE\),\s*window\.location\.search,\s*browserPreferenceStore\(\),\s*\)/);
  assert.match(main, /<App \/>/, 'legacy App without chrome');
  assert.match(main, /import\('\.\/design\/v12\/app\/v12Entry'\)\s*\.then\(\(\{renderV12\}\) => renderV12\(root\)\)\s*\.catch\(\(\) => renderLegacy\(root\)\)/);
  assert.doesNotMatch(main, /^import[^;]*design\/v12/m, 'no static V12 import');
  const example = read('.env.example');
  assert.match(example, /^VITE_UI_MODE="legacy"$/m);
});

test('heavy V12 pages are lazy chunks; the shell, dashboard and dialogs stay eager', () => {
  const chrome = read('src/design/v12/app/ApplicationChromeV12.tsx');
  for (const page of ['TutorV12', 'LibraryV12', 'ImagesV12', 'ProjectsV12', 'RecruitmentV12', 'RequestsV12', 'EngiMatchV12', 'MessagesV12', 'ProfileV12', 'LeaderboardV12', 'AdminV12', 'AdminGateV12']) {
    assert.match(chrome, new RegExp(`const ${page} = lazyPage\\(\\(\\) => import\\('`), page);
  }
  for (const module of ['tutor/TutorV12', 'library/LibraryV12', 'collab/ProjectsV12', 'collab/EngiMatchV12', 'chat/MessagesV12', 'profile/ProfileV12', 'profile/LeaderboardV12', 'admin/AdminV12']) {
    assert.doesNotMatch(chrome, new RegExp(`^import[^;]*'\\.\\./${module.replace('/', '\\/')}'`, 'm'), `${module} is not statically imported`);
  }
  assert.match(chrome, /import \{ DashboardV12 \} from '\.\.\/dashboard\/DashboardV12';/);
  assert.match(chrome, /import \{ AuthDialogV12, FeedbackDialogV12 \} from '\.\.\/auth\/AuthDialogsV12';/);
  assert.match(chrome, /<Suspense fallback=\{<div className="v12-root v12-page"><SkeletonList/, 'V12 skeleton, not the legacy spinner');
});

const user: UserProfile = { id: 'ee000000-0000-4000-8000-000000000001', username: 'real_student', xp: 340, level: 3, streak: 2, completed_quests: [], achievements: [], requests_count: 0, material_count: 0, patent_count: 0, modules_used: [], preferred_lang: 'ru' };

for (const lang of ['ru', 'kk', 'en'] as const) {
  test(`V12 leaderboard is an example, never a national ranking (${lang})`, () => {
    const t = TRANSLATIONS[lang];
    const html = renderToStaticMarkup(React.createElement(LeaderboardTab, {
      user, lang, renderV12: (controller) => React.createElement(LeaderboardV12, { controller, authenticated: true, onRequireAuth: () => undefined }),
    }));
    const text = html.replace(/<[^>]+>/g, ' ');
    assert.ok(text.includes(t.leaderboardDemoTitle), 'page title says "example"');
    assert.ok(!text.includes(t.leaderboardTitle), 'no "Kazakhstan engineers leaderboard" title');
    assert.ok(!text.includes(t.champion));
    assert.ok(text.includes(t.leaderboardUnranked), 'the real account is unranked');
    assert.doesNotMatch(text, /#\s*\d/);
    assert.equal((html.match(/v12-leaderboard__tag/g) ?? []).length, 6, 'every demo row is tagged');
  });
}

test('CSP: image previews may use blob:, nothing else may (all Vercel policies)', () => {
  const vercel = JSON.parse(read('vercel.json')) as { headers: Array<{ headers: Array<{ key: string; value: string }> }> };
  const policies = vercel.headers.flatMap((rule) => rule.headers).filter((header) => header.key === 'Content-Security-Policy').map((header) => header.value);
  assert.ok(policies.length >= 1);
  for (const policy of policies) {
    const directives = Object.fromEntries(policy.split(';').map((part) => part.trim().split(/\s+/)).map(([name, ...values]) => [name, values]));
    assert.deepEqual(directives['img-src'], ["'self'", 'https:', 'blob:']);
    for (const [name, values] of Object.entries(directives)) if (name !== 'img-src') assert.ok(!values.includes('blob:'), name);
    assert.deepEqual(directives['script-src'], ["'self'"]);
  }
  assert.match(read('src/design/v12/tutor/AttachmentPickerV12.tsx'), /URL\.createObjectURL\(/, 'the preview this enables');
});

test('production compatibility: Vite >= 6.4.6, Render start script, no unused OpenAI SDK', () => {
  const pkg = JSON.parse(read('package.json'));
  const lock = JSON.parse(read('package-lock.json'));
  const [major, minor, patch] = lock.packages['node_modules/vite'].version.split('.').map(Number);
  assert.ok(major > 6 || (major === 6 && (minor > 4 || (minor === 4 && patch >= 6))), `vite ${lock.packages['node_modules/vite'].version}`);
  assert.equal(pkg.dependencies.vite, '^6.4.6');
  assert.equal(pkg.scripts['dist/server.cjs'], 'node server-dist/server.cjs');
  assert.equal(pkg.scripts.start, 'node server-dist/server.cjs');
  assert.equal(pkg.engines.node, '24.18.0');
  assert.equal(pkg.dependencies.openai, undefined);
  assert.equal(lock.packages['node_modules/openai'], undefined);
});

test('URL-based language selection survives the merge', () => {
  const app = read('src/App.tsx');
  assert.match(app, /resolveInitialLanguage\(window\.location\.search, localStorage\.getItem\('lang'\)\)/);
  assert.match(app, /syncManualLanguageToUrl\(language\)/);
});

test('built output: the legacy entry does not reference the V12 chunk statically', { skip: !existsSync('dist/index.html') && 'run npm run build first' }, () => {
  const html = read('dist/index.html');
  assert.doesNotMatch(html, /v12Entry|TutorV12|v12-/);
  const assets = readdirSync('dist/assets');
  assert.ok(assets.some((name) => /^v12Entry-.*\.js$/.test(name)), 'V12 is a separate chunk');
  assert.ok(assets.some((name) => /^v12Entry-.*\.css$/.test(name)), 'V12 CSS is a separate file');
  const entry = assets.find((name) => html.includes(`/assets/${name}`) && name.endsWith('.css'))!;
  assert.doesNotMatch(read(`dist/assets/${entry}`), /\.v12-leaderboard|\.v12-app\b/, 'legacy CSS carries no V12 rules');
  for (const name of assets.filter((asset) => asset.endsWith('.js'))) {
    assert.doesNotMatch(read(`dist/assets/${name}`), /installQaFixtures|qa-local|v12Fixtures/, `${name} contains no QA fixtures`);
  }
});
