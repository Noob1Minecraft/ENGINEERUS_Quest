import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import React, { act, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { JSDOM } from 'jsdom';
import { APP_NAVIGATION_ITEMS } from '../src/components/appNavigation';
import { authorizedGroups, PRIMARY_IDS, MOBILE_LABELS, isMoreDestination } from '../src/design/v11/shell/shellNavigation';
import { readTheme, writeTheme, parseTheme, V11_THEME_KEY } from '../src/design/v11/shell/themeStorage';
import { ThemeProviderV11, useThemeV11 } from '../src/design/v11/shell/ThemeProviderV11';
import { SidebarV11 } from '../src/design/v11/shell/SidebarV11';
import { BottomNavV11 } from '../src/design/v11/shell/BottomNavV11';
import { HeaderV11 } from '../src/design/v11/shell/HeaderV11';
import type { Language } from '../src/types';
const read = (name: string) => readFileSync(name,'utf8');
const wrap = (element: React.ReactNode) => React.createElement(ThemeProviderV11,null,element);
test('navigation uses exactly the existing IDs and requires both auth and admin permission', () => {
  const expected = APP_NAVIGATION_ITEMS.map(item => item.id);
  for (const [auth,admin] of [[false,false],[false,true],[true,false],[true,true]]) {
    const actual = authorizedGroups(auth,admin).flatMap(group => group.items.map(item => item.id));
    assert.deepEqual(actual,expected.filter(id => id !== 'admin' || (auth && admin)));
  }
  assert.deepEqual(PRIMARY_IDS,['home','quests','ai']);
  for (const id of PRIMARY_IDS) assert.equal(isMoreDestination(id),false);
  assert.equal(isMoreDestination('messages'),true); assert.equal(isMoreDestination('workspace'),false);
});
test('theme storage validates input and tolerates denied access', () => {
  assert.equal(readTheme(undefined),'light'); assert.equal(parseTheme('system'),'light');
  assert.equal(readTheme({getItem: () => 'dark'}),'dark');
  assert.equal(readTheme({getItem: () => {throw Error('denied');}}),'light');
  let saved: string[] = []; writeTheme({setItem:(key,value)=>{saved=[key,value];}},'dark');
  assert.deepEqual(saved,[V11_THEME_KEY,'dark']);
  assert.doesNotThrow(()=>writeTheme({setItem:()=>{throw Error('denied');}},'light'));
});
for (const lang of ['ru','kk','en'] as Language[]) test('localized desktop and four-tab mobile navigation: '+lang, () => {
  const sidebar = new JSDOM(renderToStaticMarkup(wrap(React.createElement(SidebarV11,{activeTab:'documents',language:lang,onSelectTab:()=>{},authenticated:true,showAdmin:true})))).window.document;
  const nav = sidebar.querySelectorAll('button'); assert.equal(nav.length,APP_NAVIGATION_ITEMS.length);
  assert.equal(sidebar.querySelectorAll('[aria-current="page"]').length,1);
  for (const item of APP_NAVIGATION_ITEMS) assert.ok(sidebar.body.textContent?.includes(item.labels[lang]));
  const mobile = new JSDOM(renderToStaticMarkup(wrap(React.createElement(BottomNavV11,{activeTab:'ai',lang,onSelectTab:()=>{}})))).window.document;
  const buttons = mobile.querySelectorAll('.v11-bottom > button') as NodeListOf<HTMLButtonElement>; assert.equal(buttons.length,4);
  assert.deepEqual(Array.from(buttons,b=>b.textContent),[...PRIMARY_IDS.map(id=>MOBILE_LABELS[lang][id]),MOBILE_LABELS[lang].more]);
  assert.equal(buttons[2].getAttribute('aria-current'),'page'); assert.equal(buttons[3].hasAttribute('data-active'),false);
  assert.equal(buttons[3].getAttribute('aria-controls'),'v11-more-dialog'); assert.ok(mobile.getElementById('v11-more-dialog'));
});
test('DEV adapter does not import V11 runtime into the legacy entry; no theme keyed remount', () => {
  const app = read('src/App.tsx'); assert.ok(app.includes('const v11Chrome = chrome;'), 'chrome only via the V12 entry (flag) or DEV preview');
  assert.doesNotMatch(app,/from ['"][^'"]*design\/v11/); assert.doesNotMatch(read('src/main.tsx'),/v11|p1-preview/);
  assert.doesNotMatch(read('index.html'),/v11|p1-preview/);
  assert.doesNotMatch(read('vite.config.ts'),/p1-preview/);
  assert.doesNotMatch(read('src/design/v11/shell/ApplicationChromeV11.tsx'),/key=/);
  assert.ok(read('src/design/v11/shell/preview.tsx').includes('!import.meta.env.DEV || !local'));
  assert.ok(app.includes('<div className={v11Chrome ? "eq-app v11-shell" : "eq-app"}>'));
  assert.doesNotMatch(app,/<main[^>]*data-eq-v11/);
});
test('P1 styles are shell scoped and Tailwind excludes preview artifacts', () => {
  const css=read('src/design/v11/shell/shell.css').replace(/\/\*[\s\S]*?\*\//g,'');
  const selectors=[...css.matchAll(/(?:^|\})([^{}]+)\{/g)].map(match=>match[1].trim()).filter(rule=>!rule.startsWith('@'));
  for(const rule of selectors) for(const selector of rule.split(/,(?![^()]*\))/)) assert.ok(selector.trim().startsWith('.v11-shell'),selector);
  assert.doesNotMatch(css,/:root|--color-|\.eq-app__main\s*\{/);
  assert.ok(read('src/index.css').includes('@source not "./design/v11";'));
  for(const name of ['p1-preview.html','tests/v11-shell.test.ts','docs/design/v11-p1.md']) assert.ok(read('src/index.css').includes('@source not "../'+name+'";'));
  assert.match(read('src/design/v11/fonts.css'),/font-family: "EQV11 Sans"/);
  const app=read('src/App.tsx');
  assert.ok(app.includes('© 2026 Engineerus Quest')); assert.ok(app.includes('KBTU')); assert.doesNotMatch(app,/@Rixxman/);
});

test('theme preserves a mounted draft; language keyboard controls and More lifecycle work', async () => {
  const dom = new JSDOM('<html><body><div id="root"></div><main id="v11-main" tabindex="-1"></main></body></html>',{url:'http://localhost/p1-preview.html'});
  const descriptors = new Map<string,PropertyDescriptor|undefined>();
  const globals: Record<string,unknown>={window:dom.window,document:dom.window.document,HTMLElement:dom.window.HTMLElement,IS_REACT_ACT_ENVIRONMENT:true};
  for(const [key,value] of Object.entries(globals)){descriptors.set(key,Object.getOwnPropertyDescriptor(globalThis,key));Object.defineProperty(globalThis,key,{configurable:true,writable:true,value});}
  Object.defineProperty(dom.window,'matchMedia',{value:()=>({matches:false,addEventListener(){},removeEventListener(){}})});
  dom.window.requestAnimationFrame = cb => {cb(0);return 1;};
  dom.window.HTMLDialogElement.prototype.showModal=function(){this.setAttribute('open','');};
  dom.window.HTMLDialogElement.prototype.close=function(){this.removeAttribute('open');};
  let mounts=0; let selected=''; let language='';
  function Draft(){const [value,setValue]=useState('saved draft');useEffect(()=>{mounts++;},[]);const {theme,toggleTheme}=useThemeV11();return React.createElement('section',null,React.createElement('button',{id:'theme',onClick:toggleTheme},theme),React.createElement('input',{id:'draft',value,onChange:e=>setValue(e.currentTarget.value)}));}
  const headerProps={user:{username:'QA'} as any,lang:'kk' as Language,onSetLang:(lang:Language)=>{language=lang;},activeTab:'ai',onSelectTab:()=>{},onOpenProfile:()=>{},authenticated:false,onOpenFeedback:()=>{}};
  const root=createRoot(dom.window.document.getElementById('root')!);
  try {
    await act(async()=>root.render(wrap(React.createElement(React.Fragment,null,React.createElement(Draft),React.createElement(HeaderV11,headerProps),React.createElement(BottomNavV11,{activeTab:'ai',lang:'kk',onSelectTab:id=>{selected=id;},authenticated:true,showAdmin:true})))));
    const draft=dom.window.document.getElementById('draft');
    await act(async()=>dom.window.document.getElementById('theme')!.click());
    assert.equal(mounts,1);assert.equal(dom.window.document.getElementById('draft'),draft);assert.equal((draft as HTMLInputElement).value,'saved draft');assert.equal(dom.window.localStorage.getItem(V11_THEME_KEY),'dark');
    const langButton=dom.window.document.querySelector<HTMLButtonElement>('[aria-haspopup="menu"]')!;
    await act(async()=>langButton.click());
    assert.equal((dom.window.document.activeElement as HTMLElement).textContent,'Қазақша');
    await act(async()=>dom.window.document.activeElement!.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'End',bubbles:true})));
    assert.equal((dom.window.document.activeElement as HTMLElement).textContent,'English');
    await act(async()=>(dom.window.document.activeElement as HTMLButtonElement).click()); assert.equal(language,'en');assert.equal(dom.window.document.activeElement,langButton);
    const more=dom.window.document.querySelector<HTMLButtonElement>('.v11-bottom > button:last-child')!;
    await act(async()=>more.click()); assert.equal(more.getAttribute('aria-expanded'),'true'); assert.equal(dom.window.document.body.style.overflow,'hidden');
    const dialog=dom.window.document.querySelector('dialog')!; assert.equal(dialog.hasAttribute('open'),true);
    const allMenuButtons = dialog.querySelectorAll('button');
    (allMenuButtons[allMenuButtons.length - 1] as HTMLButtonElement).focus();
    await act(async()=>dom.window.document.activeElement!.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Tab',bubbles:true,cancelable:true})));
    assert.equal(dom.window.document.activeElement,allMenuButtons[0]);
    await act(async()=>dom.window.document.activeElement!.dispatchEvent(new dom.window.KeyboardEvent('keydown',{key:'Tab',shiftKey:true,bubbles:true,cancelable:true})));
    assert.equal(dom.window.document.activeElement,allMenuButtons[allMenuButtons.length - 1]);
    await act(async()=>dialog.dispatchEvent(new dom.window.Event('cancel',{cancelable:true})));
    assert.equal(more.getAttribute('aria-expanded'),'false'); assert.equal(dom.window.document.body.style.overflow,''); assert.equal(dom.window.document.activeElement,more);
    await act(async()=>more.click());
    const messages=Array.from(dialog.querySelectorAll('nav button') as NodeListOf<HTMLButtonElement>).find(button=>button.textContent==='Хабарламалар') as HTMLButtonElement;
    await act(async()=>messages.click()); assert.equal(selected,'messages'); assert.equal(dom.window.document.body.style.overflow,''); assert.equal(more.getAttribute('aria-expanded'),'false');
  } finally { await act(async()=>root.unmount());dom.window.close();for(const [key,descriptor] of descriptors){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else delete (globalThis as any)[key];} }
});
