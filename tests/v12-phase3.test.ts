// V12 phase 3 (design polish): asset optimization, contrast, narrow-screen wrapping, motion and copy.
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import sharp from 'sharp';
import { LIBRARY_COPY } from '../src/design/v12/library/libraryCopy';

const read = (file: string) => readFileSync(path.resolve(file), 'utf8').replace(/\r\n/g, '\n');
const size = (file: string) => statSync(path.resolve(file)).size;

test('fonts: subset WOFF files load first (TTF kept as fallback) and are much smaller', () => {
  const css = read('src/design/v12/base.css');
  for (const weight of ['regular', 'semibold']) {
    assert.match(css, new RegExp(`src: url\\("/fonts/eq-v11/noto-sans-${weight}\\.woff"\\) format\\("woff"\\), url\\("/fonts/eq-v11/noto-sans-${weight}\\.ttf"\\) format\\("truetype"\\);`));
    const woff = size(`public/fonts/eq-v11/noto-sans-${weight}.woff`);
    assert.ok(woff < 140_000, `${weight}.woff ${woff} B`);
    assert.ok(woff < size(`public/fonts/eq-v11/noto-sans-${weight}.ttf`) / 4);
    assert.equal(readFileSync(path.resolve(`public/fonts/eq-v11/noto-sans-${weight}.woff`)).subarray(0, 4).toString('latin1'), 'wOFF');
  }
});

test('brand: downscaled copies of the official logo are served by srcset; the original stays the fallback', async () => {
  for (const [file, width] of [['engineerus-logo-256.webp', 256], ['engineerus-logo-500.webp', 500]] as const) {
    const meta = await sharp(path.resolve('public/brand', file)).metadata();
    assert.equal(meta.width, width, file);
    assert.equal(meta.height, width, `${file} keeps the square artwork (CSS crop unchanged)`);
  }
  const brand = read('src/design/v12/ui/Brand.tsx');
  assert.match(brand, /const LOGO_SRC = '\/brand\/engineerus-logo-transparent\.png';/);
  assert.match(brand, /const LOGO_SRCSET = '\/brand\/engineerus-logo-256\.webp 256w, \/brand\/engineerus-logo-500\.webp 500w';/);
  assert.equal((brand.match(/srcSet=\{LOGO_SRCSET\}/g) ?? []).length, 2);
  assert.ok(size('public/brand/engineerus-logo-256.webp') < 10_000);
});

test('legacy landing mascot is encoded for its display size (<= 240 CSS px, 2x)', async () => {
  const file = 'src/assets/images/eq_robot_mascot_1784719916472.jpg';
  const meta = await sharp(path.resolve(file)).metadata();
  assert.equal(meta.width, 480);
  assert.ok(size(file) < 60_000, `${size(file)} B`);
});

test('document language defaults to Russian before the app sets it (crawlers, early assistive-tech reads)', () => {
  assert.match(read('index.html'), /<html lang="ru">/);
  assert.match(read('src/language.ts'), /export function syncDocumentLanguage/);
});

test('footer credits use theme text colours (attribution line was 2.9:1 on dark)', () => {
  assert.match(read('src/design/v12/app/shell.css'), /\.v12-footer \.eq-footer__credits p \{ color: var\(--v12-text-secondary\); \}/);
});

test('narrow screens: large calls to action and long page names wrap instead of being cut off', () => {
  const components = read('src/design/v12/components.css');
  assert.match(components, /@media \(max-width: 379px\) \{\s*\.v12-button--lg \{[^}]*white-space: normal;[^}]*\}\s*\.v12-button--md \{[^}]*white-space: normal;[^}]*\}\s*:is\(\.v12-button--lg, \.v12-button--md\) \.v12-button__label \{ overflow: visible; text-overflow: clip; \}/);
  assert.match(read('src/design/v12/app/shell.css'), /\.v12-header__page \{ display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2;[^}]*white-space: normal; \}/);
});

test('dashboard: an empty quest list uses the bordered empty-state presentation with the quests icon', () => {
  assert.match(read('src/design/v12/dashboard/DashboardV12.tsx'), /<Card padding="none" className="v12-dash__quest-empty"><EmptyState compact icon=\{<Flag \/>\} headingLevel=\{3\} title=\{c\.questEmpty\} \/><\/Card>/);
});

test('reduced motion: every V12 animation and transition is neutralized', () => {
  const css = read('src/design/v12/base.css');
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\.v12-root \*,\s*\.v12-root \*::before,\s*\.v12-root \*::after \{\s*animation-duration: 0\.01ms !important;\s*animation-iteration-count: 1 !important;/);
});

test('library summaries start with a capital letter (RU/KK/EN)', () => {
  assert.equal(LIBRARY_COPY.ru.summary(1, 0, 0), 'Готово: 1');
  assert.equal(LIBRARY_COPY.kk.summary(1, 2, 0), 'Дайын: 1 · өңделуде: 2');
  assert.equal(LIBRARY_COPY.en.summary(1, 0, 3), 'Ready: 1 · failed: 3');
});
