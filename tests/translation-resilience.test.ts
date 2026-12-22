// Attribution (@Rixxman) is PRESERVED pending the owner's clarification (V12 integration phase 1).
// The staging lineage (dfb9d04) removed the credit and its runtime guard on founder-reported, unverified
// permission, and replaced this file with tests proving the removal. Until the owner decides
// (docs/legal/ATTRIBUTION_REVIEW_R1.md), these tests lock in the production behaviour instead.
// If removal is approved, restore `git show dfb9d04:tests/translation-resilience.test.ts` together with
// removing the guard, all three call sites and the captions in one change.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { JSDOM } from 'jsdom';
import { Header } from '../src/components/Header';
import { RootErrorBoundary } from '../src/components/RootErrorBoundary';
import { TRANSLATIONS } from '../src/data';
import { verifySystemIntegrity } from '../src/utils/integrity';
import type { UserProfile } from '../src/types';

const user: UserProfile = { id: 'guest', username: 'student', xp: 42, level: 2, streak: 3, completed_quests: [], achievements: [], requests_count: 0, material_count: 0, patent_count: 0, modules_used: [], preferred_lang: 'ru' };

async function renderHeader(lang: 'ru' | 'kk' | 'en') {
  const dom = new JSDOM('<html><body><div id="root"></div></body></html>', { url: 'https://example.test/' });
  const globals = ['window', 'document', 'IS_REACT_ACT_ENVIRONMENT'];
  const saved = globals.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const);
  Object.defineProperties(globalThis, {
    window: { configurable: true, value: dom.window }, document: { configurable: true, value: dom.window.document },
    IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true },
  });
  const container = dom.window.document.getElementById('root')!;
  const caught: unknown[] = [];
  const root = createRoot(container, { onCaughtError: error => caught.push(error) });
  try {
    await act(async () => root.render(React.createElement(RootErrorBoundary, null, React.createElement(Header, {
      user, lang, onSetLang: () => {}, activeTab: 'home', onSelectTab: () => {},
      onOpenProfile: () => {}, authenticated: true, onOpenFeedback: () => {},
    }))));
    return { header: Boolean(container.querySelector('header')), alert: Boolean(container.querySelector('[role="alert"]')), caught: caught.length };
  } finally {
    await act(async () => root.unmount());
    dom.window.close();
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor); else Reflect.deleteProperty(globalThis, key);
    }
  }
}

for (const lang of ['ru', 'kk', 'en'] as const) {
  test(`${lang}: the @Rixxman credit is present and the header renders`, async () => {
    assert.match(TRANSLATIONS[lang].attributionCaption, /@Rixxman/);
    const result = await renderHeader(lang);
    assert.equal(result.caught, 0);
    assert.ok(result.header);
    assert.equal(result.alert, false);
  });

  test(`${lang}: a missing credit is stopped by the guard and contained by the error boundary`, async () => {
    const translation = TRANSLATIONS[lang] as Record<string, unknown>;
    const original = Object.getOwnPropertyDescriptor(translation, 'attributionCaption');
    delete translation.attributionCaption;
    try {
      const result = await renderHeader(lang);
      assert.equal(result.caught, 1, 'the guard throws');
      assert.equal(result.header, false);
      assert.ok(result.alert, 'the root error boundary shows its fallback instead of a blank page');
    } finally {
      if (original) Object.defineProperty(translation, 'attributionCaption', original);
    }
  });
}

test('the guard, its three call sites, the captions and the footer credit are all preserved', () => {
  assert.ok(existsSync('src/utils/integrity.ts'));
  assert.equal(verifySystemIntegrity('Created with support from tg: @Rixxman'), true);
  assert.throws(() => verifySystemIntegrity('Revised text'), /@Rixxman/);
  for (const file of ['src/App.tsx', 'src/components/Header.tsx', 'src/components/AIAssistantTab.tsx']) {
    const source = readFileSync(file, 'utf8');
    assert.match(source, /import \{ verifySystemIntegrity \} from '\.{1,2}\/utils\/integrity';/, file);
    assert.match(source, /verifySystemIntegrity\(t\.attributionCaption\);/, file);
  }
  const app = readFileSync('src/App.tsx', 'utf8');
  assert.match(app, /<p>\s*\{t\.foundedBy\}\s*<\/p>\s*<p>\s*\{t\.attributionCaption\}\s*<\/p>/, 'footer shows the credit (legacy and V12 footers share it)');
  assert.equal((readFileSync('src/data.ts', 'utf8').match(/attributionCaption: '[^']*@Rixxman[^']*'/g) ?? []).length, 3, 'RU/KK/EN captions');
});
