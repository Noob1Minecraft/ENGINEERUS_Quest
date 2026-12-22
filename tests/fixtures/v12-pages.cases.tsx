// Test cases for tests/v12-pages.test.ts (Phase 3: Quests and Learning & books).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { JSDOM } from 'jsdom';
import type { QuestsChromeProps } from '../../src/components/applicationChrome';
import { BOOKS, QUESTS } from '../../src/data';
import type { GamificationState } from '../../src/gamification/gamificationApi';
import type { UserProfile } from '../../src/types';
import { buildQuestViews, filterQuests, questAction, questsPageState } from '../../src/design/v12/quests/questModel';
import { QuestsV12 } from '../../src/design/v12/quests/QuestsV12';
import { LearningV12 } from '../../src/design/v12/learning/LearningV12';
import { categoryCounts, filterBooks, roadmapStages } from '../../src/design/v12/learning/learningModel';

// Line endings normalised: with core.autocrlf the working copy may be CRLF.
const read = (file: string) => readFileSync(path.resolve(file), 'utf8').replace(/\r\n/g, '\n');
const dom = (element: React.ReactElement) => new JSDOM(renderToStaticMarkup(element)).window.document;
const noop = () => undefined;
const user = (overrides: Partial<UserProfile> = {}): UserProfile => ({
  id: 'u1', username: 'Demo', xp: 0, level: 1, streak: 0, completed_quests: [], achievements: [], requests_count: 0,
  material_count: 0, patent_count: 0, modules_used: [], preferred_lang: 'en', ...overrides,
} as UserProfile);

/* ------------------------------------------------------------ quest model */

test('quest actions reproduce the legacy QuestsTab rules exactly', () => {
  assert.deepEqual(questAction('first_contact', user()), { kind: 'navigate', tab: 'ai', module: 'tutor' });
  assert.deepEqual(questAction('material_scout', user()), { kind: 'navigate', tab: 'ai', module: 'material' });
  assert.deepEqual(questAction('module_explorer', user()), { kind: 'navigate', tab: 'ai', module: 'tutor' });
  assert.deepEqual(questAction('xp_hunter', user({ xp: 99 })), { kind: 'navigate', tab: 'ai', module: 'tutor' });
  assert.deepEqual(questAction('xp_hunter', user({ xp: 100 })), { kind: 'claim' });
  assert.deepEqual(questAction('streak_master', user({ streak: 2 })), { kind: 'none' });
  assert.deepEqual(questAction('streak_master', user({ streak: 3 })), { kind: 'claim' });
  assert.deepEqual(questAction('server_defined_quest', user()), { kind: 'claim' }, 'unknown quests claim directly, as before');
  const legacy = read('src/components/QuestsTab.tsx');
  assert.match(legacy, /questId === 'xp_hunter'[\s\S]*user\.xp >= 100/);
  assert.match(legacy, /questId === 'streak_master'[\s\S]*user\.streak >= 3/);
});

test('quest status comes only from server completion and real account numbers', () => {
  const views = buildQuestViews(QUESTS, user({ xp: 340, streak: 2, modules_used: ['tutor', 'material', 'patent'], completed_quests: ['first_contact'] }), 'en', true);
  const byId = Object.fromEntries(views.map(view => [view.id, view]));
  assert.equal(byId.first_contact.status, 'completed');
  assert.equal(byId.first_contact.action.kind, 'none');
  assert.equal(byId.xp_hunter.status, 'claimable');
  assert.deepEqual(byId.streak_master.progress, { current: 2, target: 3, unit: 'days' });
  assert.equal(byId.streak_master.status, 'active');
  assert.deepEqual(byId.module_explorer.progress, { current: 3, target: 5, unit: 'modules' });
  assert.equal(byId.material_scout.status, 'available');
  assert.equal(byId.material_scout.progress, undefined, 'no invented progress for quests without a counter');
  assert.deepEqual(views.map(view => view.status), ['claimable', 'active', 'active', 'available', 'completed'], 'ready rewards first, completed last');
  assert.equal(filterQuests(views, 'completed').length, 1);
  assert.equal(filterQuests(views, 'open').length, 4);
});

test('guests see every quest as sign-in required, with no progress and no completion', () => {
  const views = buildQuestViews(QUESTS, user({ completed_quests: ['first_contact'], xp: 500 }), 'ru', false);
  assert.ok(views.every(view => view.status === 'signin' && view.progress === undefined));
});

test('quests page state: loading, error, empty and ready', () => {
  const base = { user: user(), lang: 'en' as const, authenticated: true, authLoading: false, accountLoading: false, accountReady: true };
  assert.equal(questsPageState({ ...base, quests: {}, accountLoading: true, accountReady: false }).kind, 'loading');
  assert.equal(questsPageState({ ...base, quests: {}, accountReady: false }).kind, 'error');
  assert.equal(questsPageState({ ...base, quests: {} }).kind, 'empty');
  assert.equal(questsPageState({ ...base, quests: QUESTS }).kind, 'ready');
  assert.equal(questsPageState({ ...base, quests: QUESTS, authLoading: true }).kind, 'loading');
});

/* ------------------------------------------------------------- quests page */

const gamification: GamificationState = {
  progression: { total_xp: 340, level: 3, xp_into_level: 40, xp_needed_for_next_level: 150, progress_percent: 27 },
  streak: { current: 2, longest: 6, last_active_date: null, timezone: 'Asia/Almaty' },
  daily_quests: [{ id: 'd1', name: { en: 'Three questions' }, description: { en: 'Ask three' }, xp_reward: 30, cycle_key: '2026-12-16', status: 'in_progress', progress: { current: 2, target: 3 }, completed_at: null }],
  weekly_quests: [],
  achievements: [{ slug: 'a1', category: 'learning', name: { en: 'First question' }, description: { en: 'Asked' }, xp_reward: 20, earned_at: '2026-12-13' }, { slug: 'a2', category: 'learning', name: { en: 'Locked one' }, description: { en: 'Later' }, xp_reward: 50, earned_at: null }],
  skills: [], quest_chains: [],
};
function questProps(overrides: Partial<QuestsChromeProps> = {}): QuestsChromeProps {
  const u = user({ id: 'u1', xp: 340, streak: 2, modules_used: ['tutor'], completed_quests: ['first_contact'] });
  return {
    user: u, lang: 'en', authenticated: true, authLoading: false, accountLoading: false,
    account: { profile: { id: 'u1' }, completed_quests: ['first_contact'], progress: { total_xp: 340, level: 3 } } as unknown as QuestsChromeProps['account'],
    quests: QUESTS, gamification, gamificationStatus: 'ready',
    onCompleteQuest: async () => undefined, onNavigate: noop, onRequireAuth: noop, ...overrides,
  };
}

test('quests page renders real progress, statuses, rewards, recurring quests and achievements', () => {
  const doc = dom(<QuestsV12 {...questProps()} />);
  assert.equal(doc.querySelectorAll('h1').length, 1);
  assert.equal(doc.querySelectorAll('.v12-quest-row').length, 5);
  assert.match(doc.body.textContent ?? '', /1 of 5 completed/);
  assert.ok(doc.querySelector('.v12-quest-row--claimable button'), 'claimable quest offers the claim action');
  assert.match(doc.querySelector('.v12-quest-row--claimable')?.textContent ?? '', /Claim reward \(\+40 XP\)/);
  assert.ok(doc.querySelector('.v12-quest-row--completed'));
  assert.equal(doc.querySelectorAll('.v12-recurring__item').length, 1);
  assert.equal(doc.querySelectorAll('.v12-achievement').length, 2);
  assert.equal(doc.querySelectorAll('.v12-achievement--earned').length, 1);
  assert.ok(doc.querySelector('[role=radiogroup]'), 'status filter');
  assert.ok(doc.querySelector('[role=status][aria-live=polite]'), 'claim results are announced');
});

test('quests page guest, loading and error states never show invented numbers', () => {
  const guest = dom(<QuestsV12 {...questProps({ authenticated: false, account: null, gamification: null, gamificationStatus: 'idle' })} />);
  const guestText = guest.body.textContent ?? '';
  assert.match(guestText, /Sign in to track quests/);
  assert.ok(!guest.querySelector('.v12-stat'), 'no stat tiles for guests');
  assert.doesNotMatch(guestText, /Now: \d+ XP|Current streak: \d/);
  assert.ok(guest.querySelector('.v12-quest-row--signin'));

  const loading = dom(<QuestsV12 {...questProps({ quests: {}, account: null, accountLoading: true, gamification: null, gamificationStatus: 'loading' })} />);
  assert.ok(loading.querySelector('[aria-busy="true"]'));
  assert.ok(loading.querySelector('[role=status]'));

  const failed = dom(<QuestsV12 {...questProps({ quests: {}, account: null })} />);
  assert.ok(failed.querySelector('[role=alert]'));
  assert.match(failed.body.textContent ?? '', /Could not load quests/);
  assert.ok(!failed.querySelector('.v12-stat'), 'no summary built from a failed account');
});

/* ------------------------------------------------------------ learning page */

test('learning path shows the five existing stages without any completion data', () => {
  for (const lang of ['ru', 'kk', 'en'] as const) {
    const stages = roadmapStages(lang);
    assert.equal(stages.length, 5);
    assert.ok(stages.every(stage => stage.title && !/^\d+\./.test(stage.title) && stage.topics.length > 0), lang);
  }
  const doc = dom(<LearningV12 lang="ru" onNavigate={noop} />);
  assert.equal(doc.querySelectorAll('.v12-path__stage').length, 5);
  assert.equal(doc.querySelectorAll('.v12-path [aria-current], .v12-path .v12-steps__item--complete, .v12-path [role=progressbar]').length, 0, 'no completion, current step or progress');
  assert.match(doc.body.textContent ?? '', /не отслеживается/);
});

test('library keeps every reviewed book, filters and safe external links', () => {
  assert.equal(filterBooks(BOOKS, 'all', 'all').length, BOOKS.length);
  assert.equal(filterBooks(BOOKS, 'kz', 'all').length, BOOKS.filter(book => book.lang === 'kz').length);
  assert.equal(filterBooks(BOOKS, 'kz', 'electrical').length, 0, 'empty combination reaches the empty state');
  assert.deepEqual(categoryCounts(BOOKS, 'all'), {
    all: BOOKS.length,
    mechanical: BOOKS.filter(b => b.category === 'mechanical').length,
    electrical: BOOKS.filter(b => b.category === 'electrical').length,
    robotics: BOOKS.filter(b => b.category === 'robotics').length,
  });
  const doc = dom(<LearningV12 lang="kk" onNavigate={noop} />);
  const links = [...doc.querySelectorAll('a.v12-book__open')];
  assert.equal(links.length, BOOKS.length);
  for (const [index, link] of links.entries()) {
    assert.equal(link.getAttribute('href'), BOOKS[index].sourceUrl);
    assert.equal(link.getAttribute('target'), '_blank');
    assert.equal(link.getAttribute('rel'), 'noopener noreferrer');
    assert.match(link.textContent ?? '', /жаңа қойындыда ашылады/);
  }
  const groups = [...doc.querySelectorAll('[role=radiogroup]')];
  assert.equal(groups.length, 2);
  assert.ok(groups.every(group => group.querySelectorAll('[role=radio][aria-checked="true"]').length === 1));
});

/* ------------------------------------------------------------------ wiring */

test('App renders V12 pages only through DEV-only slots and keeps the legacy pages otherwise', () => {
  const app = read('src/App.tsx');
  assert.match(app, /const QuestsPage = v11Chrome\?\.Quests;/);
  assert.match(app, /const LearningPage = v11Chrome\?\.Learning;/);
  assert.match(app, /\{activeTab === 'quests' && !QuestsPage && \(\s*<QuestsTab/);
  assert.match(app, /LearningPage\s*\?\s*<LearningPage lang=\{lang\} onNavigate=\{handleNavigateToQuest\} \/>\s*:\s*<RoadmapBooksTab lang=\{lang\} \/>/);
  assert.match(app, /onCompleteQuest=\{handleCompleteQuest\} onNavigate=\{handleNavigateToQuest\}/);
  // Slots come only from the chrome prop: the V12 entry (UI flag) or the DEV preview. The legacy
  // entry renders <App /> without chrome, so legacy pages stay the default.
  assert.match(app, /const v11Chrome = chrome;/);
  assert.match(read('src/main.tsx'), /<App \/>/);
  assert.match(read('src/main.tsx'), /if \(uiMode === 'v12'\) \{/);
  const chrome = read('src/design/v12/app/ApplicationChromeV12.tsx');
  assert.match(chrome, /Quests: QuestsV12,/);
  assert.match(chrome, /Learning: LearningV12,/);
});

test('Phase 3 styles use tokens and keep text >= 12 px', () => {
  for (const file of ['src/design/v12/app/pages.css', 'src/design/v12/quests/quests.css', 'src/design/v12/learning/learning-page.css']) {
    const css = read(file).replace(/\/\*[\s\S]*?\*\//g, '');
    assert.deepEqual([...css.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map(m => m[0]), [], `${file} has raw colours`);
    for (const match of css.matchAll(/font-size:\s*([^;}]+)/g)) {
      const value = match[1].trim();
      const px = value.endsWith('px') ? parseFloat(value) : value.endsWith('rem') ? parseFloat(value) * 16 : null;
      if (px !== null) assert.ok(px >= 12, `${file}: ${value}`);
    }
  }
});
