// Test cases for tests/design-system-v12.test.ts (JSX needs a .tsx module).
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { JSDOM } from 'jsdom';
import {
  AnswerFeedback, AnswerInput, Button, Checkbox, Dialog, EngDiagram, Formula, IconButton, Input, PinnedSupport, ProgressBar,
  ProgressRing, QuestCard, SegmentedControl, SolutionStep, SolutionSteps, StepProgress, Switch, Tabs, TutorHintPanel, parseDecimal,
} from '../../src/design/v12/ui';
import { Showcase } from '../../src/design/v12/showcase/Showcase';
import { LANGUAGE_SAMPLES, SHOWCASE_COPY, type ShowcaseLanguage } from '../../src/design/v12/showcase/showcaseCopy';

const root = path.resolve('.');
// Line endings normalised: with core.autocrlf the working copy may be CRLF.
const read = (file: string) => readFileSync(path.resolve(root, file), 'utf8').replace(/\r\n/g, '\n');
const V12 = 'src/design/v12';
const CSS_FILES = ['tokens.css', 'base.css', 'components.css', 'learning.css'].map(name => `${V12}/${name}`);
const html = (element: React.ReactElement) => renderToStaticMarkup(element);
const dom = (markup: string) => new JSDOM(markup).window.document;

/* ----------------------------------------------------------------- helpers */

function importGraph(entry: string, visited = new Set<string>(), dynamic = true): Set<string> {
  const file = path.resolve(root, entry);
  if (visited.has(file)) return visited;
  visited.add(file);
  const text = readFileSync(file, 'utf8');
  const specs = [...text.matchAll(/(?:import|export)\s+(?:[^'";]*?\s+from\s*)?['"]([^'"]+)['"]/g), ...(dynamic ? text.matchAll(/import\(\s*['"]([^'"]+)['"]\s*\)/g) : [])].map(match => match[1]);
  for (const spec of specs) {
    if (!spec.startsWith('.')) continue;
    const base = path.resolve(path.dirname(file), spec);
    const target = ['', '.ts', '.tsx', '.css', '/index.ts', '/index.tsx'].map(ext => base + ext).find(candidate => existsSync(candidate) && statSync(candidate).isFile());
    assert.ok(target, `Unresolved import ${spec} in ${file}`);
    importGraph(path.relative(root, target), visited, dynamic);
  }
  return visited;
}

function themeTokens(theme: 'light' | 'dark'): Record<string, string> {
  const css = read(`${V12}/tokens.css`);
  const block = css.match(new RegExp(`\\[data-eq-v12\\]\\[data-theme="${theme}"\\]\\s*\\{([\\s\\S]*?)\\n\\}`));
  assert.ok(block, `Missing ${theme} block`);
  return Object.fromEntries([...block[1].matchAll(/--v12-([a-z0-9-]+):\s*([^;]+);/g)].map(([, name, value]) => [name, value.trim()]));
}

const channel = (value: number) => { const v = value / 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
const luminance = (hex: string) => {
  const [r, g, b] = hex.replace('#', '').match(/../g)!.map(part => parseInt(part, 16));
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
};
const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};

/** Minimal TrueType cmap lookup (formats 4 and 12). */
function glyphIndex(font: Buffer, code: number): number {
  let cmap = 0;
  for (let i = 0; i < font.readUInt16BE(4); i++) {
    const at = 12 + i * 16;
    if (font.toString('ascii', at, at + 4) === 'cmap') cmap = font.readUInt32BE(at + 8);
  }
  assert.ok(cmap, 'Font has no cmap table');
  for (let i = 0; i < font.readUInt16BE(cmap + 2); i++) {
    const sub = cmap + font.readUInt32BE(cmap + 4 + i * 8 + 4);
    const format = font.readUInt16BE(sub);
    if (format === 4 && code <= 0xffff) {
      const count = font.readUInt16BE(sub + 6) / 2;
      const ends = sub + 14, starts = ends + count * 2 + 2, deltas = starts + count * 2, ranges = deltas + count * 2;
      for (let s = 0; s < count; s++) {
        const start = font.readUInt16BE(starts + s * 2), end = font.readUInt16BE(ends + s * 2);
        if (code < start || code > end) continue;
        const delta = font.readInt16BE(deltas + s * 2), range = font.readUInt16BE(ranges + s * 2);
        if (!range) return (code + delta) & 0xffff;
        const value = font.readUInt16BE(ranges + s * 2 + range + (code - start) * 2);
        return value ? (value + delta) & 0xffff : 0;
      }
    }
    if (format === 12) {
      const groups = font.readUInt32BE(sub + 12);
      for (let g = 0; g < groups; g++) {
        const at = sub + 16 + g * 12;
        const start = font.readUInt32BE(at), end = font.readUInt32BE(at + 4);
        if (code >= start && code <= end) return font.readUInt32BE(at + 8) + (code - start);
      }
    }
  }
  return 0;
}

/* --------------------------------------------------------------- isolation */

test('V12 showcase is a separate DEV entry that the production graph cannot reach', () => {
  const preview = read('v12-preview.html');
  assert.match(preview, /src="\/src\/design\/v12\/showcase\/main\.tsx"/);
  assert.match(preview, /noindex,nofollow/);
  assert.doesNotMatch(read('index.html'), /v12/);
  // Legacy (default) entry: no V12 code statically. V12 (flag) chunk: never the showcase, previews or fixtures.
  for (const file of importGraph('src/main.tsx', new Set(), false)) assert.doesNotMatch(file.replaceAll('\\', '/'), /\/design\/v12\//);
  for (const file of importGraph('src/main.tsx')) assert.doesNotMatch(file.replaceAll('\\', '/'), /\/design\/v12\/(showcase\/|app\/preview\.tsx|app\/v12Fixtures\.ts)/);
  const main = read(`${V12}/showcase/main.tsx`);
  assert.match(main, /import\.meta\.env\.DEV/);
  assert.match(main, /localhost/);
});

test('V12 library and showcase import only their own code: no App, auth, API, analytics or storage', () => {
  for (const file of importGraph(`${V12}/showcase/main.tsx`)) {
    const normalized = file.replaceAll('\\', '/');
    assert.match(normalized, /\/src\/design\/v12\/|\/src\/types\.ts$/, normalized);
    if (/\.tsx?$/.test(file)) {
      assert.doesNotMatch(readFileSync(file, 'utf8'), /\bfetch\s*\(|apiFetch|supabase|AuthProvider|@vercel\/analytics|localStorage|sessionStorage/i, normalized);
    }
  }
});

test('index.css only gains Tailwind scan exclusions for V12', () => {
  const css = read('src/index.css');
  for (const source of ['./design/v12', '../v12-preview.html', '../tests/design-system-v12.test.ts', '../tests/fixtures/design-system-v12.cases.tsx', '../docs/design/v12-phase1.md']) {
    assert.ok(css.includes(`@source not "${source}";`), source);
  }
});

test('every V12 document is excluded from the production Tailwind scan', () => {
  const css = read('src/index.css');
  for (const name of readdirSync(path.resolve(root, 'docs/design')).filter((file: string) => /^v12/.test(file))) {
    assert.ok(css.includes(`@source not "../docs/design/${name}";`), `docs/design/${name} would leak words into production CSS`);
  }
});

/* ------------------------------------------------------------------ tokens */

test('light and dark themes define exactly the same semantic tokens', () => {
  const light = themeTokens('light');
  const dark = themeTokens('dark');
  assert.deepEqual(Object.keys(light).sort(), Object.keys(dark).sort());
  assert.ok(Object.keys(light).length >= 50, `only ${Object.keys(light).length} tokens`);
});

test('components consume tokens only (no raw colours except the documented logo plate)', () => {
  for (const file of [`${V12}/components.css`, `${V12}/learning.css`]) {
    const css = read(file).replace(/\/\*[\s\S]*?\*\//g, '');
    const raw = [...css.matchAll(/#[0-9a-fA-F]{3,8}\b/g)].map(match => match[0]);
    const allowed = file.endsWith('components.css') ? ['#FFFFFF'] : [];
    assert.deepEqual(raw.filter(value => !allowed.includes(value)), [], file);
  }
});

const TAILWIND_GREYS = new Set([
  // slate, gray, zinc, neutral (50–950)
  '#F8FAFC', '#F1F5F9', '#E2E8F0', '#CBD5E1', '#94A3B8', '#64748B', '#475569', '#334155', '#1E293B', '#0F172A', '#020617',
  '#F9FAFB', '#F3F4F6', '#E5E7EB', '#D1D5DB', '#9CA3AF', '#6B7280', '#4B5563', '#374151', '#1F2937', '#111827', '#030712',
  '#FAFAFA', '#F4F4F5', '#E4E4E7', '#D4D4D8', '#A1A1AA', '#71717A', '#52525B', '#3F3F46', '#27272A', '#18181B', '#09090B',
  '#F5F5F5', '#E5E5E5', '#D4D4D4', '#A3A3A3', '#737373', '#525252', '#404040', '#262626', '#171717', '#0A0A0A',
]);
const TAILWIND_BLUES = new Set(['#1D4ED8', '#2563EB', '#3B82F6', '#1E40AF', '#60A5FA', '#93C5FD']);

test('palette is our own: primary is not Tailwind blue, greys are not Tailwind slate/gray/zinc/neutral', () => {
  for (const theme of ['light', 'dark'] as const) {
    const tokens = themeTokens(theme);
    for (const [name, value] of Object.entries(tokens)) {
      if (!value.startsWith('#')) continue;
      assert.ok(!TAILWIND_GREYS.has(value.toUpperCase()), `${theme} ${name} uses Tailwind grey ${value}`);
      assert.ok(!TAILWIND_BLUES.has(value.toUpperCase()), `${theme} ${name} uses Tailwind blue ${value}`);
    }
  }
  assert.equal(themeTokens('light').accent, '#245BDB');
});

type Pair = [fg: string, bg: string, min: number];
const SURFACES = ['canvas', 'surface', 'surface-raised', 'surface-sunken'];
const PAIRS: Pair[] = [
  ...['text', 'text-secondary', 'text-tertiary'].flatMap(fg => SURFACES.map(bg => [fg, bg, 4.5] as Pair)),
  ...['border-boundary', 'control-border'].flatMap(fg => SURFACES.map(bg => [fg, bg, 3] as Pair)),
  ...['accent-text', 'reward', 'ai', 'success', 'warning', 'danger'].flatMap(fg => ['canvas', 'surface'].map(bg => [fg, bg, 4.5] as Pair)),
  ['accent-text', 'accent-subtle', 4.5], ['reward', 'reward-subtle', 4.5], ['ai', 'ai-subtle', 4.5],
  ['success', 'success-subtle', 4.5], ['warning', 'warning-subtle', 4.5], ['danger', 'danger-subtle', 4.5],
  ['on-accent', 'accent', 4.5], ['on-accent', 'accent-hover', 4.5], ['on-danger', 'danger-solid', 4.5],
  // Fills (non-text graphics: progress, quest rail, AI avatar) need 3:1 against the surface they sit on.
  ['reward-solid', 'surface', 3], ['ai-solid', 'surface', 3], ['accent', 'surface', 3], ['success-solid', 'surface', 3],
  ['focus', 'canvas', 3], ['focus', 'surface', 3],
];

/** Exported for the delivery report via V12_REPORT=1. */
function measuredContrast() {
  return (['light', 'dark'] as const).flatMap(theme => {
    const tokens = themeTokens(theme);
    return PAIRS.map(([fg, bg, min]) => ({ theme, fg, bg, min, ratio: Number(contrast(tokens[fg], tokens[bg]).toFixed(2)) }));
  });
}

test('measured contrast: text >= 4.5:1, boundaries and fills >= 3:1 in both themes', () => {
  const rows = measuredContrast();
  if (process.env.V12_REPORT) console.log(JSON.stringify(rows));
  const failures = rows.filter(row => row.ratio < row.min);
  assert.deepEqual(failures, []);
});

test('reward (orange) and AI (teal) have separate text and fill shades in both themes', () => {
  for (const theme of ['light', 'dark'] as const) {
    const tokens = themeTokens(theme);
    assert.notEqual(tokens.reward, tokens['reward-solid'], `${theme} reward`);
    assert.notEqual(tokens.ai, tokens['ai-solid'], `${theme} ai`);
  }
});

/* -------------------------------------------------------------- typography */

test('no text smaller than 12 px in V12 styles; mobile tab labels use caption size', () => {
  const tokens = read(`${V12}/tokens.css`);
  const sizes = Object.fromEntries([...tokens.matchAll(/--v12-text-([a-z0-9-]+):\s*([\d.]+)rem/g)].map(([, name, rem]) => [name, Number(rem) * 16]));
  for (const [name, px] of Object.entries(sizes)) assert.ok(px >= 12, `--v12-text-${name} is ${px}px`);
  for (const file of [...CSS_FILES, `${V12}/showcase/showcase.css`]) {
    const css = read(file).replace(/\/\*[\s\S]*?\*\//g, '');
    for (const match of css.matchAll(/font-size:\s*([^;}]+)/g)) {
      const value = match[1].trim();
      const px = value.endsWith('px') ? parseFloat(value) : value.endsWith('rem') ? parseFloat(value) * 16 : null;
      if (px !== null) assert.ok(px >= 12, `${file}: font-size ${value}`);
    }
  }
  assert.match(read(`${V12}/components.css`), /\.v12-tab-bar__item \{[^}]*font-size: var\(--v12-text-caption\)/);
});

test('formulas get tabular numerals and tuned sub/superscripts', () => {
  const css = read(`${V12}/learning.css`);
  assert.match(css, /\.v12-formula \{[^}]*tabular-nums/);
  assert.match(css, /font-size: max\(0\.72em, 0\.75rem\)/, 'sub/sup never render below 12 px');
  assert.match(css, /sub, \.v12-root sub \{ bottom: -0\.28em; \}/);
  assert.match(css, /sup, \.v12-root sup \{ top: -0\.5em; \}/);
  const markup = html(<Formula>ΣF<sub>x</sub> = R<sub>1</sub> + 10<sup>3</sup></Formula>);
  assert.match(markup, /class="v12-formula">ΣF<sub>x<\/sub> = R<sub>1<\/sub> \+ 10<sup>3<\/sup>/);
});

test('bundled Noto Sans (both weights) covers Kazakh letters and every showcase string', () => {
  const kazakh = 'әғқңөұүһіӘҒҚҢӨҰҮҺІ';
  const copyText = JSON.stringify(SHOWCASE_COPY) + JSON.stringify(LANGUAGE_SAMPLES) + 'ΣΔ·−–—…';
  const characters = [...new Set([...kazakh, ...copyText])].filter(char => char.codePointAt(0)! > 0x20);
  for (const weight of ['regular', 'semibold']) {
    const font = readFileSync(path.resolve(root, `public/fonts/eq-v11/noto-sans-${weight}.ttf`));
    const missing = characters.filter(char => glyphIndex(font, char.codePointAt(0)!) === 0);
    assert.deepEqual(missing, [], `${weight} missing glyphs`);
    for (const char of kazakh) assert.ok(glyphIndex(font, char.codePointAt(0)!) > 0, `${weight} lacks ${char}`);
  }
});

/* ------------------------------------------------------------- components */

test('buttons expose loading, disabled and icon-only names correctly', () => {
  const doc = dom(html(<div>
    <Button variant="primary" loading>Saving</Button>
    <Button disabled>Off</Button>
    <IconButton label="Copy" icon={<svg />} pressed />
  </div>));
  const [loading, disabled, icon] = [...doc.querySelectorAll('button')];
  assert.equal(loading.getAttribute('aria-busy'), 'true');
  assert.equal(loading.getAttribute('type'), 'button');
  assert.ok(disabled.hasAttribute('disabled'));
  assert.equal(icon.getAttribute('aria-label'), 'Copy');
  assert.equal(icon.getAttribute('aria-pressed'), 'true');
});

test('tabs and segmented control use roving tabindex and ARIA selection', () => {
  const doc = dom(html(<div>
    <Tabs id="t" label="Sections" value="b" onValueChange={() => undefined} items={[{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }]} />
    <SegmentedControl label="View" value="x" onValueChange={() => undefined} options={[{ value: 'x', label: 'X' }, { value: 'y', label: 'Y' }]} />
  </div>));
  const tabs = [...doc.querySelectorAll('[role=tab]')];
  assert.equal(doc.querySelector('[role=tablist]')?.getAttribute('aria-label'), 'Sections');
  assert.deepEqual(tabs.map(tab => [tab.getAttribute('aria-selected'), tab.getAttribute('tabindex')]), [['false', '-1'], ['true', '0']]);
  assert.equal(tabs[1].getAttribute('aria-controls'), 't-panel-b');
  const radios = [...doc.querySelectorAll('[role=radio]')];
  assert.equal(doc.querySelector('[role=radiogroup]')?.getAttribute('aria-label'), 'View');
  assert.deepEqual(radios.map(radio => radio.getAttribute('aria-checked')), ['true', 'false']);
});

test('fields link labels, hints and errors; switches are native checkboxes with role=switch', () => {
  const doc = dom(html(<div>
    <Input id="len" label="Length" suffix="m" hint="Metres" error="Too long" />
    <Checkbox id="c" label="Marked" />
    <Switch id="s" label="Hints" />
  </div>));
  const input = doc.getElementById('len')!;
  assert.equal(doc.querySelector('label[for="len"]')?.textContent, 'Length');
  assert.equal(input.getAttribute('aria-invalid'), 'true');
  assert.deepEqual(input.getAttribute('aria-describedby')?.split(' '), ['len-error', 'len-hint']);
  assert.equal(doc.getElementById('len-error')?.textContent, 'Too long');
  assert.equal(doc.getElementById('c')?.getAttribute('type'), 'checkbox');
  assert.equal(doc.getElementById('s')?.getAttribute('role'), 'switch');
});

test('dialog is a native <dialog> labelled by its title with a named close button', () => {
  const doc = dom(html(<Dialog open={false} onClose={() => undefined} title="Delete?" description="Gone for good" closeLabel="Close" />));
  const dialog = doc.querySelector('dialog')!;
  assert.equal(doc.getElementById(dialog.getAttribute('aria-labelledby')!)?.textContent, 'Delete?');
  assert.equal(doc.getElementById(dialog.getAttribute('aria-describedby')!)?.textContent, 'Gone for good');
  assert.ok(dialog.querySelector('button[aria-label="Close"]'));
});

test('progress components expose values; step progress marks the current step', () => {
  const doc = dom(html(<div>
    <ProgressBar label="XP" value={640} max={1000} valueText="640 / 1000 XP" tone="reward" />
    <ProgressBar label="Thinking" />
    <ProgressRing label="Quests" value={3} max={5} valueText="3 / 5" />
    <StepProgress label="Steps" current={1} statusLabels={{ complete: 'done', current: 'now', upcoming: 'later' }} steps={[{ id: '1', label: 'One' }, { id: '2', label: 'Two' }, { id: '3', label: 'Three' }]} />
  </div>));
  const bars = [...doc.querySelectorAll('[role=progressbar]')];
  assert.equal(bars[0].getAttribute('aria-valuenow'), '640');
  assert.equal(bars[0].getAttribute('aria-valuetext'), '640 / 1000 XP');
  assert.equal(bars[1].hasAttribute('aria-valuenow'), false, 'indeterminate bar has no value');
  assert.equal(bars[2].getAttribute('aria-valuemax'), '5');
  const items = [...doc.querySelectorAll('.v12-steps__item')];
  assert.deepEqual(items.map(item => item.getAttribute('aria-current')), [null, 'step', null]);
  assert.match(items[0].textContent ?? '', /done/);
});

/* -------------------------------------------------------- learning (Brilliant) */

test('parseDecimal accepts dot or comma decimals and rejects expressions', () => {
  assert.equal(parseDecimal('7,5'), 7.5);
  assert.equal(parseDecimal(' 7.50 '), 7.5);
  assert.equal(parseDecimal('-12'), -12);
  assert.equal(parseDecimal('1e3'), 1000);
  for (const bad of ['', 'abc', '7,5,1', '2+3', '1/2', '7.5kN']) assert.equal(parseDecimal(bad), null, bad);
});

test('AnswerInput shows the unit, flags malformed numbers and never decides correctness itself', () => {
  const good = dom(html(<AnswerInput id="ra" label="R_A" value="7,5" onValueChange={() => undefined} unit="кН" formatError="Enter a number" />));
  assert.equal(good.querySelector('.v12-answer__unit')?.textContent, 'кН');
  assert.equal(good.getElementById('ra')?.getAttribute('inputmode'), 'decimal');
  assert.equal(good.getElementById('ra')?.hasAttribute('aria-invalid'), false);
  assert.ok(good.querySelector('.v12-answer--idle'), 'state comes only from the caller');
  const bad = dom(html(<AnswerInput id="ra" label="R_A" value="7,5,1" onValueChange={() => undefined} unit="kN" formatError="Enter a number" />));
  assert.equal(bad.getElementById('ra')?.getAttribute('aria-invalid'), 'true');
  assert.equal(bad.getElementById('ra-error')?.textContent, 'Enter a number');
});

test('answer feedback covers correct, incorrect, hint and pending as polite status messages', () => {
  for (const kind of ['correct', 'incorrect', 'hint', 'pending'] as const) {
    const doc = dom(html(<AnswerFeedback kind={kind} title={kind} />));
    const node = doc.querySelector('.v12-feedback')!;
    assert.equal(node.getAttribute('role'), 'status');
    assert.ok(node.classList.contains(`v12-feedback--${kind}`));
  }
});

test('solution steps render done/current/locked/error with text states and body only when open', () => {
  const labels = { done: 'Done', current: 'Current', locked: 'Locked', error: 'Fix' };
  const doc = dom(html(<SolutionSteps label="Solution">
    <SolutionStep index={1} title="Diagram" state="done" stateLabels={labels} summary="ok">BODY-1</SolutionStep>
    <SolutionStep index={2} title="Equations" state="current" stateLabels={labels}>BODY-2</SolutionStep>
    <SolutionStep index={3} title="Solve" state="locked" stateLabels={labels}>BODY-3</SolutionStep>
    <SolutionStep index={4} title="Sign" state="error" stateLabels={labels}>BODY-4</SolutionStep>
  </SolutionSteps>));
  const steps = [...doc.querySelectorAll('.v12-solution-step')];
  assert.deepEqual(steps.map(step => step.getAttribute('aria-current')), [null, 'step', null, null]);
  const text = steps.map(step => step.textContent ?? '');
  assert.ok(!text[0].includes('BODY-1') && text[1].includes('BODY-2') && !text[2].includes('BODY-3') && text[3].includes('BODY-4'));
  assert.match(text[2], /Locked/);
  assert.match(text[3], /Fix/);
});

test('Tutor hint panel lists only revealed hints with counts; quest card shows XP and progress', () => {
  const panel = dom(html(<TutorHintPanel title="Hints" hints={[{ id: '1', text: 'First' }]} total={3} hintLabel={(n, t) => `Hint ${n} of ${t}`} emptyText="None" />));
  assert.equal(panel.querySelectorAll('.v12-tutor-hint').length, 1);
  assert.match(panel.body.textContent ?? '', /Hint 1 of 3/);
  assert.match(panel.querySelector('.v12-tutor-panel__count')?.textContent ?? '', /1 \/ 3/);
  const quest = dom(html(<QuestCard title="Beams" rewardXp={150} status="active" statusLabel="In progress" progress={{ value: 2, max: 3, label: 'Progress', valueText: '2 of 3' }} />));
  assert.match(quest.querySelector('.v12-quest__reward')?.textContent ?? '', /\+150 XP/);
  assert.equal(quest.querySelector('[role=progressbar]')?.getAttribute('aria-valuenow'), '2');
  assert.ok(quest.querySelector('.v12-progress--reward'), 'quest progress uses the reward (orange) tone');
});

test('diagram primitives are accessible, theme-driven SVG with non-scaling strokes', () => {
  const doc = dom(html(<EngDiagram width={100} height={60} title="Pinned support A"><PinnedSupport x={50} y={20} label="A" /></EngDiagram>));
  const svg = doc.querySelector('svg')!;
  assert.equal(svg.getAttribute('role'), 'img');
  assert.equal(doc.getElementById(svg.getAttribute('aria-labelledby')!.split(' ')[0])?.textContent, 'Pinned support A');
  assert.ok(svg.querySelector('[vector-effect="non-scaling-stroke"]'));
  assert.doesNotMatch(svg.outerHTML, /(fill|stroke)="#/, 'colours come from CSS tokens');
});

/* ---------------------------------------------------------------- showcase */

test('showcase renders every section in RU/KK/EN × light/dark with localized units', () => {
  const units: Record<ShowcaseLanguage, [string, string]> = { ru: ['кН', 'м'], kk: ['кН', 'м'], en: ['kN', 'm'] };
  for (const lang of ['ru', 'kk', 'en'] as const) {
    assert.deepEqual([SHOWCASE_COPY[lang].units.force, SHOWCASE_COPY[lang].units.length], units[lang]);
    for (const theme of ['light', 'dark'] as const) {
      const doc = dom(html(<Showcase theme={theme} lang={lang} onThemeChange={() => undefined} onLangChange={() => undefined} />));
      const app = doc.querySelector('.sc-app')!;
      assert.equal(app.getAttribute('data-theme'), theme);
      assert.equal(app.getAttribute('lang'), lang);
      for (const id of ['foundations', 'navigation', 'surfaces', 'forms', 'overlays', 'states', 'progress', 'learning', 'themes']) {
        assert.ok(doc.getElementById(id), `${lang}/${theme} missing #${id}`);
      }
      assert.equal(doc.querySelectorAll('h1').length, 1);
      assert.ok(doc.querySelector('.sc-skip[href="#sc-main"]'));
      assert.ok((doc.querySelector('.v12-answer__unit')?.textContent ?? '') === units[lang][0]);
      assert.ok(doc.querySelector('.sc-theme-preview[data-theme="light"]') && doc.querySelector('.sc-theme-preview[data-theme="dark"]'));
      for (const button of doc.querySelectorAll('button')) {
        const name = button.getAttribute('aria-label') || button.textContent?.trim();
        assert.ok(name, `${lang}/${theme}: unnamed button ${button.outerHTML.slice(0, 80)}`);
      }
    }
  }
});

test('all three languages provide the same copy structure', () => {
  const shape = (value: unknown): unknown => (Array.isArray(value) ? value.map(shape) : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, shape(inner)])) : typeof value);
  assert.deepEqual(shape(SHOWCASE_COPY.ru), shape(SHOWCASE_COPY.en));
  assert.deepEqual(shape(SHOWCASE_COPY.kk), shape(SHOWCASE_COPY.en));
});
