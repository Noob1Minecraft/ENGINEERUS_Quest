import assert from 'node:assert/strict';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FoundationPreview } from '../src/design/v11/FoundationPreview';
import { FOUNDATION_COPY, FOUNDATION_PALETTES } from '../src/design/v11/previewCopy';

const read = (file: string) => readFileSync(path.resolve(file), 'utf8');
const cssFiles = ['src/design/v11/tokens.css', 'src/design/v11/foundation.css'];
function graph(entry: string, visited = new Set<string>(), dynamic = true): Set<string> {
  const file = path.resolve(entry);
  if (visited.has(file)) return visited;
  visited.add(file);
  const text = readFileSync(file, 'utf8');
  const imports = [...text.matchAll(/(?:import|export)\s+(?:[^'";]*?\s+from\s*)?['"]([^'"]+)['"]/g), ...(dynamic ? text.matchAll(/import\(\s*['"]([^'"]+)['"]\s*\)/g) : [])];
  for (const match of imports) {
    if (!match[1].startsWith('.')) continue;
    const base = path.resolve(path.dirname(file), match[1]);
    const target = ['', '.ts', '.tsx', '.css', '/index.ts', '/index.tsx'].map(ext => base + ext).find(candidate => existsSync(candidate) && statSync(candidate).isFile());
    assert.ok(target, `Unresolved relative import ${match[1]} in ${file}`);
    graph(target, visited, dynamic);
  }
  return visited;
}

test('P0 preview has its own entry and cannot be reached by the default application graph', () => {
  const html = read('p0-preview.html');
  assert.match(html, /src="\/src\/design\/v11\/preview\.tsx"/);
  assert.match(html, /body class="eq-v11-preview-document"/);
  assert.doesNotMatch(read('index.html'), /p0-preview|eq-v11|design\/v11/);
  // The default (legacy) entry statically reaches no V11/V12 design code.
  for (const file of graph('src/main.tsx', new Set(), false)) assert.doesNotMatch(file.replaceAll('\\','/'), /\/design\/v11\//);
  // The flag-gated V12 chunk may reuse V11 data modules, but never the P0 preview or QA fixtures.
  for (const file of graph('src/main.tsx')) assert.doesNotMatch(file.replaceAll('\\','/'), /\/design\/v11\/(preview\.tsx|shell\/preview\.tsx|shell\/qaFixtures\.ts)$/);
});

test('preview imports only React, type definitions, its own code and the official logo component', () => {
  for (const file of graph('src/design/v11/preview.tsx')) {
    const normalized = file.replaceAll('\\','/');
    assert.ok(/\/src\/design\/v11\//.test(normalized) || /\/src\/components\/BrandLogo\.tsx$/.test(normalized) || /\/src\/types\.ts$/.test(normalized), normalized);
    if (/\.tsx?$/.test(file)) assert.doesNotMatch(readFileSync(file,'utf8'), /\bfetch\s*\(|apiFetch|supabase|AuthProvider|Analytics|localStorage|sessionStorage/);
  }
});

function selectors(text: string): string[] {
  const result: string[] = []; let depth = 0; let start = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] === '(') depth++;
    if (text[i] === ')') depth--;
    if (text[i] === ',' && depth === 0) { result.push(text.slice(start,i).trim()); start = i+1; }
  }
  result.push(text.slice(start).trim()); return result;
}
function checkRules(text: string) {
  text = text.replace(/\/\*[\s\S]*?\*\//g,''); let cursor = 0;
  while (cursor < text.length) {
    const open = text.indexOf('{',cursor); if (open < 0) break;
    const rule = text.slice(cursor,open).trim(); let depth=1; let end=open+1;
    while (end < text.length && depth) { if(text[end]==='{') depth++; if(text[end]==='}') depth--; end++; }
    assert.equal(depth,0,'Unclosed CSS block'); const body=text.slice(open+1,end-1);
    if (rule.startsWith('@media')) checkRules(body);
    else if (rule.startsWith('@font-face')) assert.match(body,/font-family:\s*"EQV11 Sans"/);
    else for (const selector of selectors(rule)) assert.ok(selector.startsWith('[data-eq-v11]') || selector==='body.eq-v11-preview-document', `Unscoped selector: ${selector}`);
    cursor=end;
  }
}
test('every style selector is opt-in scoped; fonts have a unique family and tokens a unique prefix', () => {
  for (const file of cssFiles) checkRules(read(file));
  const tokens=read(cssFiles[0]);
  for (const [,name] of tokens.matchAll(/(--[\w-]+)\s*:/g)) assert.ok(name.startsWith('--eq-v11-'));
  assert.doesNotMatch(tokens,/:root|--color-/);
});

for (const language of ['ru','kk','en'] as const) for (const theme of ['light','dark'] as const) {
  test(`preview renders localized, labelled controls and the official logo: ${language}/${theme}`, () => {
    const html=renderToStaticMarkup(React.createElement(FoundationPreview,{initialLanguage:language,initialTheme:theme}));
    assert.ok(html.includes(FOUNDATION_COPY[language].title));
    assert.match(html,new RegExp(`data-theme="${theme}"`));
    assert.match(html,/src="\/brand\/engineerus-logo-transparent\.png"/);
    assert.match(html,/alt="Engineerus Quest"/);
    assert.match(html,/for="p0-field"/);
    assert.match(html,/aria-busy="true"/);
    assert.match(html,/disabled=""/);
    assert.equal((html.match(/aria-pressed="true"/g) || []).length,1);
    for (const hex of Object.values(FOUNDATION_PALETTES[theme])) assert.ok(html.includes(hex));
    assert.doesNotMatch(html,/undefined|NaN/);
  });
}

function glyph(font: Buffer, code: number): number {
  let cmap=0;
  for(let i=0;i<font.readUInt16BE(4);i++){const at=12+i*16;if(font.toString('ascii',at,at+4)==='cmap')cmap=font.readUInt32BE(at+8);}
  assert.ok(cmap,'Font has no cmap');
  for(let i=0;i<font.readUInt16BE(cmap+2);i++){
    const sub=cmap+font.readUInt32BE(cmap+4+i*8+4); const format=font.readUInt16BE(sub);
    if(format===12){for(let g=0;g<font.readUInt32BE(sub+12);g++){const at=sub+16+g*12;const start=font.readUInt32BE(at),end=font.readUInt32BE(at+4);if(code>=start&&code<=end)return font.readUInt32BE(at+8)+code-start;}}
    if(format===4&&code<=0xffff){const count=font.readUInt16BE(sub+6)/2;const ends=sub+14,starts=ends+count*2+2,deltas=starts+count*2,ranges=deltas+count*2;
      for(let s=0;s<count;s++){const start=font.readUInt16BE(starts+s*2),end=font.readUInt16BE(ends+s*2);if(code<start||code>end)continue;const delta=font.readInt16BE(deltas+s*2),range=font.readUInt16BE(ranges+s*2);if(!range)return(code+delta)&0xffff;const value=font.readUInt16BE(ranges+s*2+range+(code-start)*2);return value?(value+delta)&0xffff:0;}
    }
  }
  return 0;
}
const fontHashes={
  'noto-sans-regular.ttf':'5be701a9511117e73603bdab95947feef4f18bd1851dbddc30659370b26c69f1',
  'noto-sans-semibold.ttf':'d28e6da8972668eff5b2faacb865cab11195aba6b0683aee040d20a04928817b',
};
for(const [name,hash] of Object.entries(fontHashes)) test(`${name} matches the approved artifact and covers RU/KK/EN copy`,()=>{
  const font=readFileSync(path.resolve('public/fonts/eq-v11',name));
  assert.equal(createHash('sha256').update(font).digest('hex'),hash);
  const samples=JSON.stringify(FOUNDATION_COPY)+'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzЁёЙйӘәҒғҚқҢңӨөҰұҮүҺһІі';
  for(const char of new Set(samples))if(!/\s/.test(char))assert.ok(glyph(font,char.codePointAt(0)!),`Missing glyph ${char} in ${name}`);
  assert.match(read('public/fonts/eq-v11/OFL.txt'),/SIL OPEN FONT LICENSE/);
});

function luminance(hex:string){return hex.match(/[a-f\d]{2}/gi)!.map(x=>parseInt(x,16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);}
function contrast(a:string,b:string){const values=[luminance(a),luminance(b)].sort((x,y)=>x-y);return(values[1]+.05)/(values[0]+.05);}
for(const theme of ['light','dark'] as const)test(`semantic text, controls and focus meet selected AA contrast targets: ${theme}`,()=>{
  const tokens=read(cssFiles[0]);const block=tokens.split(`[data-eq-v11][data-theme="${theme}"] {`)[1].split('}')[0];
  const values=Object.fromEntries([...block.matchAll(/--eq-v11-([\w-]+):\s*(#[A-Fa-f\d]{6})/g)].map(m=>[m[1],m[2]]));
  for(const [fg,bg,target]of [['text','surface',4.5],['muted','surface',4.5],['muted','canvas',4.5],['on-accent','accent',4.5],['on-accent','accent-hover',4.5],['accent','selected',4.5],['danger','surface',4.5],['success','surface',4.5],['control-border','surface',3],['focus','canvas',3]] as const)assert.ok(contrast(values[fg],values[bg])>=target,`${fg}/${bg}: ${contrast(values[fg],values[bg]).toFixed(2)}`);
});
