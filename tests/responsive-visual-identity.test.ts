import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';

function source(file: string): string {
  return readFileSync(path.resolve(file), 'utf8');
}

test('browser title uses the Engineerus Quest product name', () => {
  const html = source('index.html');

  // The SEO title (fc9d3d0) keeps the product name first: "Engineerus Quest — …" (AUD-14).
  assert.match(html, /<title>Engineerus Quest(?: — [^<]+)?<\/title>/u);
  assert.doesNotMatch(html, /edu-assistant-v2/iu);
});

test('official Engineerus logo asset is reused across shell, mobile navigation, and auth', () => {
  const logo = source('src/components/BrandLogo.tsx');
  const shell = source('src/components/Header.tsx') + source('src/components/AppSidebar.tsx');
  const mobile = source('src/components/BottomNav.tsx');
  const auth = source('src/components/AuthModal.tsx');

  assert.equal(existsSync(path.resolve('public/brand/engineerus-logo-transparent.png')), true);
  assert.match(logo, /engineerus-logo-transparent\.png/u);
  assert.match(logo, /alt=\{decorative \? '' : 'Engineerus Quest'\}/u);
  assert.match(logo, /width=\{500\}[\s\S]*height=\{500\}/u);
  for (const component of [shell, mobile, auth]) assert.match(component, /<BrandLogo/u);
});

test('corrective palette uses the approved warm paper, plum, teal, reward, and ink roles', () => {
  const css = source('src/index.css');
  for (const token of ['#fbf7f4', '#5c2a63', '#176e7a', '#f0356b', '#241a26']) {
    assert.match(css.toLowerCase(), new RegExp(token, 'u'));
  }
  assert.doesNotMatch(css, /body\s*\{[^}]*overflow-x\s*:\s*hidden/su);
});

test('Tutor is a viewport workspace with independent transcript scrolling and a mobile history drawer', () => {
  const app = source('src/App.tsx');
  const assistant = source('src/components/AIAssistantTab.tsx');
  const css = source('src/index.css');

  assert.match(app, /eq-app__main--workspace/u);
  assert.match(assistant, /eq-ai-chat-column/u);
  assert.match(assistant, /eq-ai-chat-frame--embedded/u);
  assert.match(assistant, /eq-ai-history-drawer__backdrop/u);
  assert.match(assistant, /showDesktopHistory/u);
  assert.match(assistant, /aria-controls="ai-chat-history-panel"/u);
  assert.match(assistant, /messages\.length <= 1/u);
  assert.match(css, /height:\s*calc\(100dvh/u);
  assert.match(css, /eq-ai-transcript[^}]*overscroll-behavior:\s*contain/su);
  assert.match(css, /eq-ai-history-drawer__panel[^}]*height:\s*100%/su);
  assert.match(css, /has-history[^}]*grid-template-columns:\s*clamp\(13rem, 18vw, 16rem\) minmax\(0, 1fr\)/su);
  assert.match(css, /eq-ai-view-switcher[^}]*button\[class\*="bg-blue"\][^}]*color:\s*white/su);
  assert.match(css, /eq-ai-prompts > div:last-child[^}]*display:\s*flex[^}]*overflow-x:\s*auto/su);
  assert.match(css, /eq-ai-history \{ width:\s*100%/u);
  assert.doesNotMatch(app, /Доступ ограничен, функции могут меняться/u);
  assert.match(app, /onOpenFeedback=\{\(\) => setFeedbackOpen\(true\)\}/u);
});

test('Tutor module descriptions and compact suggestions remain localized', () => {
  const assistant = source('src/components/AIAssistantTab.tsx');
  const css = source('src/index.css');

  for (const description of [
    'Инженерный помощник', 'Материалы и стандарты', 'Патенты и формулы', 'Стандарты и нормы', 'Команда и проекты',
    'Инженерлік көмекші', 'Материалдар мен стандарттар', 'Патенттер мен формулалар', 'Стандарттар мен нормалар', 'Команда мен жобалар',
    'Engineering assistant', 'Materials and standards', 'Patents and formulas', 'Standards and codes', 'Teams and projects',
  ]) assert.match(assistant, new RegExp(description, 'u'));

  for (const prompt of [
    'Реакции опор балки', 'Теорема Карно и цикл Стирлинга', 'Кинематика и динамика',
    'Арқалық тіректерінің реакциялары', 'Карно теоремасы және Стирлинг циклі', 'Кинематика және динамика',
    'Beam support reactions', 'Carnot theorem and Stirling cycle', 'Kinematics and dynamics',
  ]) assert.match(assistant, new RegExp(prompt, 'u'));

  assert.match(assistant, /config\.description\[lang\]/u);
  assert.match(css, /eq-ai-module__description[^}]*font-size:\s*0\.58rem/su);
  assert.match(css, /eq-ai-module__description[^}]*color:\s*inherit[^}]*opacity:\s*0\.82/su);
  assert.match(css, /eq-ai-module__description[^}]*letter-spacing:\s*-0\.01em/su);
  assert.match(css, /eq-ai-module__description[^}]*line-height:\s*1\.25/su);
  assert.match(css, /eq-ai-prompts > div:last-child[^}]*grid-template-columns:\s*repeat\(3, minmax\(0, 1fr\)\)/su);
  assert.match(css, /eq-ai-prompt:focus-visible[^}]*outline:\s*2px solid var\(--color-ai\)/su);
  assert.match(css, /eq-ai-prompt:nth-child\(3\)[^}]*grid-column:\s*1 \/ -1/su);
  assert.doesNotMatch(assistant, /Кинематика vs динамика|Kinematics vs dynamics/u);
});

test('Tutor fullscreen messages preserve readable semantic contrast', () => {
  const assistant = source('src/components/AIAssistantTab.tsx');
  const css = source('src/index.css');

  assert.match(assistant, /eq-ai-message__meta/u);
  assert.match(assistant, /eq-ai-message__timestamp/u);
  assert.match(assistant, /eq-ai-message__content/u);
  assert.match(assistant, /eq-ai-chat-frame--fullscreen/u);
  assert.match(assistant, /eq-ai-message--assistant/u);
  assert.match(css, /eq-ai-message__content \{ color:\s*var\(--eq-ai-message-text\); \}/u);
  assert.match(css, /--eq-ai-user-message-text:\s*#fff/u);
  assert.match(css, /eq-ai-message\.bg-blue-700 \.eq-ai-message__content \{ color:\s*var\(--eq-ai-user-message-text\); \}/u);
  assert.match(css, /eq-ai-message__meta,[\s\S]*eq-ai-message__timestamp \{ color:\s*var\(--eq-ai-message-muted\); \}/u);
  assert.match(css, /eq-ai-message__content \.markdown-body a[^}]*color:\s*var\(--eq-ai-message-link\)/su);
  assert.match(css, /eq-ai-message__content \.markdown-body code:not\(pre code\)[^}]*color:\s*var\(--eq-ai-inline-code-text\)/su);
  assert.match(css, /eq-ai-message__content \.markdown-body pre[^}]*background:\s*#0f172a[^}]*color:\s*#f8fafc/su);
  assert.match(css, /eq-ai-chat-frame--fullscreen[^}]*--eq-ai-message-text:\s*#f8fafc/su);
});

test('responsive rules cover phone, tablet, and constrained laptop table layouts', () => {
  const css = source('src/index.css');
  assert.match(css, /@media \(max-width: 47\.999rem\)/u);
  assert.match(css, /@media \(min-width: 48rem\)/u);
  assert.match(css, /@media \(min-width: 64rem\)/u);
  assert.match(css, /@media \(max-width: 74\.999rem\)[\s\S]*eq-document-table__head \{ display: none;/u);
  assert.match(css, /env\(safe-area-inset-bottom\)/u);
});
