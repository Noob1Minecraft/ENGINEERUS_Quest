import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import React, { act, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { JSDOM } from 'jsdom';
import { RootErrorBoundary } from '../src/components/RootErrorBoundary';

for (const language of ['ru', 'kk', 'en'] as const) {
  for (const phase of ['render', 'effect'] as const) {
    test(`root boundary contains ${phase} errors with a safe ${language} fallback`, async () => {
      const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', { url: 'https://example.test/?view=profile#saved' });
      const previous = Object.fromEntries(['window', 'document', 'IS_REACT_ACT_ENVIRONMENT'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
      Object.defineProperties(globalThis, {
        window: { configurable: true, value: dom.window },
        document: { configurable: true, value: dom.window.document },
        IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true },
      });
      dom.window.localStorage.setItem('lang', language);
      dom.window.localStorage.setItem('session-test', 'preserved');
      dom.window.document.documentElement.lang = language;
      const container = dom.window.document.getElementById('root')!;
      const root = createRoot(container, { onCaughtError: () => {} });
      function BrokenChild() {
        useEffect(() => { if (phase === 'effect') throw new Error('private-user-value secret-token internal-stack'); }, []);
        if (phase === 'render') throw new Error('private-user-value secret-token internal-stack');
        return React.createElement('p', null, 'normal content');
      }
      try {
        await act(async () => { root.render(React.createElement(RootErrorBoundary, null, React.createElement(BrokenChild))); });
        const fallback = container.querySelector('main[role="alert"]');
        assert.ok(fallback);
        assert.equal(fallback.getAttribute('lang'), language);
        assert.match(fallback.textContent!, new RegExp({ ru: 'Не удалось', kk: 'Қолданбаны', en: 'could not' }[language]));
        assert.ok(fallback.querySelector('button[type="button"]'));
        assert.doesNotMatch(container.innerHTML, /private-user-value|secret-token|internal-stack|Error:|at BrokenChild/);
        assert.equal(dom.window.localStorage.getItem('session-test'), 'preserved');
        assert.equal(dom.window.location.href, 'https://example.test/?view=profile#saved');
      } finally {
        await act(async () => root.unmount());
        dom.window.close();
        for (const [key, descriptor] of Object.entries(previous)) {
          if (descriptor) Object.defineProperty(globalThis, key, descriptor);
          else Reflect.deleteProperty(globalThis, key);
        }
      }
    });
  }
}

test('healthy root renders children and root wiring protects the auth provider and analytics', async () => {
  const { renderToStaticMarkup } = await import('react-dom/server');
  assert.equal(renderToStaticMarkup(React.createElement(RootErrorBoundary, null, React.createElement('nav', null, 'normal navigation'))), '<nav>normal navigation</nav>');
  const source = readFileSync('src/main.tsx', 'utf8');
  assert.match(source, /<RootErrorBoundary>\s*<AuthProvider>[\s\S]*<App\s*\/>[\s\S]*<\/AuthProvider>\s*<Analytics\s*\/>\s*<\/RootErrorBoundary>/);
});

for (const unavailableStorage of [false, true]) {
  test(`fallback uses document language with ${unavailableStorage ? 'blocked' : 'invalid'} storage`, async () => {
    const dom = new JSDOM('<html lang="kk"><body><div id="root"></div></body></html>', { url: 'https://example.test/' });
    if (unavailableStorage) Object.defineProperty(dom.window, 'localStorage', { get() { throw new Error('Storage unavailable'); } });
    else dom.window.localStorage.setItem('lang', 'unsupported');
    const descriptors = Object.fromEntries(['window', 'document', 'IS_REACT_ACT_ENVIRONMENT'].map(key => [key, Object.getOwnPropertyDescriptor(globalThis, key)]));
    Object.defineProperties(globalThis, {
      window: { configurable: true, value: dom.window }, document: { configurable: true, value: dom.window.document },
      IS_REACT_ACT_ENVIRONMENT: { configurable: true, value: true },
    });
    const container = dom.window.document.getElementById('root')!;
    const root = createRoot(container, { onCaughtError: () => {} });
    function BrokenChild(): React.ReactNode { throw new Error('private error'); }
    try {
      await act(async () => root.render(React.createElement(RootErrorBoundary, null, React.createElement(BrokenChild))));
      assert.equal(container.querySelector('main')?.getAttribute('lang'), 'kk');
    } finally {
      await act(async () => root.unmount()); dom.window.close();
      for (const [key, descriptor] of Object.entries(descriptors)) {
        if (descriptor) Object.defineProperty(globalThis, key, descriptor);
        else Reflect.deleteProperty(globalThis, key);
      }
    }
  });
}
