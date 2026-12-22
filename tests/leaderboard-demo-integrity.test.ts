// R1 hotfix: synthetic leaderboard rows must never be presented as verified, real standings.
// The behaviour tests below render the component and inspect the markup only: they do not depend on any
// new export, so each assertion independently fails against a component that makes ranking claims.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import * as leaderboardModule from '../src/components/LeaderboardTab';
import { TRANSLATIONS } from '../src/data';
import type { Language, UserProfile } from '../src/types';

const { LeaderboardTab } = leaderboardModule;
const LANGS: Language[] = ['ru', 'kk', 'en'];
const signedIn: UserProfile = {
  id: '00000000-0000-4000-8000-000000000011', username: 'engineer_one', xp: 340, level: 3, streak: 2,
  completed_quests: [], achievements: [], requests_count: 0, material_count: 0, patent_count: 0, modules_used: [], preferred_lang: 'ru',
};
const guest: UserProfile = { ...signedIn, id: 'guest', username: 'Студент_Инженер', xp: 0, level: 1, streak: 0 };
const render = (user: UserProfile, lang: Language) => renderToStaticMarkup(React.createElement(LeaderboardTab, { user, lang }));
const count = (html: string, needle: string | RegExp) => typeof needle === 'string' ? html.split(needle).length - 1 : (html.match(new RegExp(needle.source, 'g')) ?? []).length;
// React escapes text content; compare against escaped strings.
const esc = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
/** Rows rendered for other people (every list item except the visitor's own row). */
const otherRows = (html: string) => count(html, /role="listitem" class="eq-leaderboard-row(?! is-current)/);
/** Visible text only (tags removed), to search for claims regardless of markup. */
const visibleText = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

const CLAIMS: Record<Language, RegExp[]> = {
  ru: [/Чемпион/i, /в Казахстане/i, /Твоя позиция/i, /Таблица лидеров инженеров Казахстана/i, /Топ Студентов-Инженеров/i, /соревнуются за звание/i],
  kk: [/Чемпион/i, /Қазақстанда/i, /Сіздің орныңыз/i, /Қазақстан инженерлерінің рейтингі/i, /Үздік Студент-Инженерлер/i],
  en: [/Champion/i, /in Kazakhstan/i, /Your Position/i, /Kazakhstan Engineering Leaderboard/i, /Top Engineering Students/i, /compete for the title/i],
};

for (const lang of LANGS) {
  const t = TRANSLATIONS[lang];

  test(`disclosure: the page states that the ranking is a demonstration (${lang})`, () => {
    const html = render(signedIn, lang);
    assert.ok(t.leaderboardDemoNotice, 'demonstration notice exists in translations');
    assert.ok(html.includes(esc(t.leaderboardDemoNotice)), 'demonstration notice is visible');
    assert.match(html, /role="note"[^>]*>.*?<\/p>/, 'notice is exposed to assistive technology');
    assert.ok(html.includes(esc(t.leaderboardDemoTitle)), 'title says it is an example');
  });

  test(`disclosure: every row for another person carries the example badge (${lang})`, () => {
    const html = render(signedIn, lang);
    const rows = otherRows(html);
    assert.ok(rows > 0, 'demo rows are rendered');
    assert.equal(count(html, `>${esc(t.leaderboardDemoBadge)}<`), rows, 'one example badge per non-visitor row');
    assert.equal(count(html, 'data-row-source="demo"'), rows, 'each row declares its demo source');
  });

  test(`no misleading claims: champion, national position or real-ranking wording (${lang})`, () => {
    for (const user of [signedIn, guest]) {
      const text = visibleText(render(user, lang));
      for (const claim of CLAIMS[lang]) assert.doesNotMatch(text, claim, `must not show: ${claim}`);
    }
  });

  test(`no misleading claims: the visitor is never given a rank (${lang})`, () => {
    for (const user of [signedIn, guest]) {
      const html = render(user, lang);
      assert.doesNotMatch(visibleText(html), /#\s*\d+/, 'no "#N" position');
      assert.match(html, /is-current"><span class="eq-leaderboard-row__rank"[^>]*>—</, 'visitor row shows "—"');
      assert.ok(html.includes(esc(t.leaderboardUnranked)), 'visitor is labelled as not ranked');
      assert.doesNotMatch(html, /is-leading/, 'no highlighted leader row');
    }
  });

  test(`real counters stay real; guests are not shown as ranked (${lang})`, () => {
    assert.ok(render(signedIn, lang).includes(`${signedIn.xp} XP · Lvl ${signedIn.level}`));
    const guestHtml = render(guest, lang);
    assert.ok(guestHtml.includes(esc(t.leaderboardGuestStats)), 'guests are asked to sign in');
    assert.ok(!guestHtml.includes('0 XP · Lvl 1'));
  });
}

test('data: every bundled leaderboard row is typed as demonstration data', () => {
  const rows = (leaderboardModule as { LEADERBOARD_DEMO_ROWS?: ReadonlyArray<{ source: string; name: string }> }).LEADERBOARD_DEMO_ROWS;
  assert.ok(Array.isArray(rows) && rows.length > 0, 'demo rows are exported with an explicit source');
  for (const row of rows!) assert.equal(row.source, 'demo', row.name);
});

test('source: the frontend never consumes a server ranking or hard-codes a position', () => {
  const files: string[] = [];
  const walk = (dir: string) => { for (const entry of readdirSync(dir)) { const full = path.join(dir, entry); if (statSync(full).isDirectory()) walk(full); else if (/\.(ts|tsx)$/.test(entry)) files.push(full); } };
  walk(path.resolve('src'));
  const all = files.map(file => readFileSync(file, 'utf8')).join('\n');
  assert.doesNotMatch(all, /\/api\/leaderboard/, 'no client code consumes the undisclosed API seed');
  const component = readFileSync(path.resolve('src/components/LeaderboardTab.tsx'), 'utf8');
  assert.doesNotMatch(component, /t\.(champion|yourPosition|inKazakhstan|leaderboardTitle|leaderboardDesc|topEngineers)\b/);
  assert.doesNotMatch(component, />#\d|['"]#\d|>0?7</);
});

test('copy: RU/KK/EN provide every new leaderboard string', () => {
  const keys = ['leaderboardDemoNotice', 'leaderboardPersonalStats', 'leaderboardUnranked', 'leaderboardDemoEyebrow', 'leaderboardDemoTitle', 'leaderboardDemoBadge', 'leaderboardGuestStats'];
  for (const lang of LANGS) for (const key of keys) assert.ok(TRANSLATIONS[lang][key]?.trim(), `${lang}.${key}`);
});

test('API: the public leaderboard endpoint labels its seed as demonstration data', async () => {
  const { default: express } = await import('express');
  const { createLeaderboardRouter } = await import('../server/routes/leaderboard');
  const { withServer } = await import('./helpers');
  const app = express();
  app.use(createLeaderboardRouter());
  await withServer(app, async (base) => {
    const body = await (await fetch(`${base}/api/leaderboard`)).json();
    assert.equal(body.demo, true, 'clients can never mistake the seed for a real ranking');
    assert.equal(body.total, body.leaderboard.length);
    for (const row of body.leaderboard) assert.deepEqual(Object.keys(row).sort(), ['level', 'name', 'rank', 'streak', 'xp'], 'no account ids');
  });
  const server = readFileSync(path.resolve('server.ts'), 'utf8');
  assert.match(server, /app\.use\(createLeaderboardRouter\(\)\)/);
  assert.doesNotMatch(server, /LEADERBOARD_SEED/, 'no second, unlabelled copy of the seed');
});
