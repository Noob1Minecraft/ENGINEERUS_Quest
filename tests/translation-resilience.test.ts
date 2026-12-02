import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { JSDOM } from 'jsdom';
import { Header } from '../src/components/Header';
import { RootErrorBoundary } from '../src/components/RootErrorBoundary';
import { TRANSLATIONS } from '../src/data';
import type { UserProfile } from '../src/types';

const user: UserProfile = { id: 'guest', username: 'student', xp: 42, level: 2, streak: 3, completed_quests: [], achievements: [], requests_count: 0, material_count: 0, patent_count: 0, modules_used: [], preferred_lang: 'ru' };

for (const lang of ['ru', 'kk', 'en'] as const) {
  for (const caption of [undefined, 'Revised translation']) {
    test(`${lang} header remains usable with ${caption === undefined ? 'missing' : 'changed'} legacy credit text`, async () => {
      const dom = new JSDOM('<html><body><div id="root"></div></body></html>', { url: 'https://example.test/' });
      const globals = ['window', 'document', 'IS_REACT_ACT_ENVIRONMENT'];
      const saved = globals.map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const);
      Object.defineProperties(globalThis, {
        window: { configurable: true, value: dom.window }, document: { configurable: true, value: dom.window.document },
        IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true },
      });
      const translation = TRANSLATIONS[lang] as Record<string, unknown>;
      const key = 'attributionCaption';
      const original = Object.getOwnPropertyDescriptor(translation, key);
      if (caption === undefined) delete translation[key]; else translation[key] = caption;
      const container = dom.window.document.getElementById('root')!;
      const caught: unknown[] = [];
      const root = createRoot(container, { onCaughtError: error => caught.push(error) });
      let selected = '';
      try {
        await act(async () => root.render(React.createElement(RootErrorBoundary, null, React.createElement(Header, {
          user, lang, onSetLang: () => {}, activeTab: 'home', onSelectTab: () => {},
          onOpenProfile: () => { selected = 'profile'; }, authenticated: true, onOpenFeedback: () => {},
        }))));
        assert.equal(caught.length, 0, 'translation changes must not throw during effects');
        assert.ok(container.querySelector('header'));
        assert.equal(container.querySelector('[role="alert"]'), null);
        const profile = [...container.querySelectorAll('button')].find(button => button.textContent?.includes(user.username));
        assert.ok(profile);
        await act(async () => profile.click());
        assert.equal(selected, 'profile');
      } finally {
        await act(async () => root.unmount());
        if (original) Object.defineProperty(translation, key, original); else delete translation[key];
        dom.window.close();
        for (const [key, descriptor] of saved) {
          if (descriptor) Object.defineProperty(globalThis, key, descriptor); else Reflect.deleteProperty(globalThis, key);
        }
      }
    });
  }
}

test('all former guard call sites are independent of credit text', () => {
  for (const file of ['src/App.tsx', 'src/components/Header.tsx', 'src/components/AIAssistantTab.tsx', 'src/data.ts']) {
    assert.doesNotMatch(readFileSync(file, 'utf8'), /@Rixxman|verifySystemIntegrity|REQUIRED_ATTRIBUTION_TAG|REQUIRED_TG_HANDLE|attributionCaption/);
  }
  assert.equal(existsSync('src/utils/integrity.ts'), false);
});
