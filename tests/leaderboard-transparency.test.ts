import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import express from 'express';
import { JSDOM } from 'jsdom';
import { LeaderboardTab } from '../src/components/LeaderboardTab';
import { TRANSLATIONS } from '../src/data';
import type { UserProfile } from '../src/types';
import { createLeaderboardRouter } from '../server/routes/leaderboard';

const user: UserProfile = { id: 'guest', username: 'local-student', xp: 9001, level: 23, streak: 31, completed_quests: [], achievements: [], requests_count: 0, material_count: 0, patent_count: 0, modules_used: [], preferred_lang: 'ru' };
for (const lang of ['ru', 'kk', 'en'] as const) {
  test(`leaderboard discloses demo data and preserves unranked real user stats in ${lang}`, () => {
    const snapshot = structuredClone(user);
    const html = renderToStaticMarkup(React.createElement(LeaderboardTab, { user, lang }));
    assert.ok(TRANSLATIONS[lang].leaderboardDemoNotice);
    assert.ok(html.includes(TRANSLATIONS[lang].leaderboardDemoNotice));
    assert.ok(html.includes(TRANSLATIONS[lang].leaderboardUnranked));
    const document = new JSDOM(html).window.document;
    assert.equal(document.querySelector('.is-current .eq-leaderboard-row__rank')?.textContent, '—');
    assert.doesNotMatch(document.querySelector('.eq-leaderboard__position')!.textContent!, /#7/);
    assert.doesNotMatch(html, /undefined/);
    for (const value of [user.username, user.xp, user.level, user.streak]) assert.ok(html.includes(String(value)));
    assert.deepEqual(user, snapshot);
  });
}

test('leaderboard API preserves the legacy rows and total and explicitly identifies demo data', async () => {
  const app = express();
  app.use(createLeaderboardRouter());
  const server = app.listen(0, '127.0.0.1');
  await new Promise<void>(resolve => server.once('listening', resolve));
  try {
    const address = server.address();
    assert.ok(address && typeof address !== 'string');
    const response = await fetch(`http://127.0.0.1:${address.port}/api/leaderboard`);
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.demo, true);
    assert.equal(body.total, 5);
    assert.deepEqual(body.leaderboard, [
      { rank: 1, name: 'Арман Сериков (Satbayev Univ)', xp: 1450, level: 15, streak: 18 },
      { rank: 2, name: 'Алина Киимбаева (AUES)', xp: 1220, level: 13, streak: 14 },
      { rank: 3, name: 'Данияр Касымов (NU)', xp: 980, level: 10, streak: 9 },
      { rank: 4, name: 'Темирлан Беков (KazNU)', xp: 750, level: 8, streak: 7 },
      { rank: 5, name: 'Аружан Муратова (ENU)', xp: 620, level: 7, streak: 5 },
    ]);
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});
