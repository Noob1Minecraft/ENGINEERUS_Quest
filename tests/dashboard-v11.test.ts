import assert from 'node:assert/strict';
import test from 'node:test';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { JSDOM } from 'jsdom';
import { DashboardContentV11 } from '../src/design/v11/dashboard/DashboardV11';
import { DASHBOARD_COPY } from '../src/design/v11/dashboard/dashboardCopy';
import { emptyHistory, latestAttempt, orderChats, resumeChat, useDashboardHistory, type SavedChat } from '../src/design/v11/dashboard/dashboardData';
import type { DashboardChromeProps } from '../src/components/applicationChrome';
import type { Language, CanonicalUser } from '../src/types';
import { QUESTS } from '../src/data';
const read=(file:string)=>readFileSync(file,'utf8');
const chat:SavedChat={id:'saved-id',title:'Existing account conversation',module:'material',createdAt:'2026-12-01',updatedAt:'2026-12-12'};
const props:DashboardChromeProps={user:{id:'guest',username:'Guest',xp:0,level:1,streak:0,completed_quests:[],achievements:[],requests_count:0,material_count:0,patent_count:0,modules_used:[],preferred_lang:'ru'},lang:'ru',authenticated:false,userId:null,authLoading:false,account:null,accountLoading:false,gamification:null,gamificationStatus:'idle',quests:QUESTS,betaParticipant:null,betaStatus:'idle',betaCompleting:false,onNavigate:()=>{},onRequireAuth:()=>{},onRetryOnboarding:()=>{},onCompleteOnboarding:()=>{}};
const account={profile:{id:'user-id'},private_settings:{preferred_lang:'ru'},progress:{total_xp:37,level:2},completed_quests:['first_contact']} as CanonicalUser;
const html=(extra:Partial<React.ComponentProps<typeof DashboardContentV11>>={})=>renderToStaticMarkup(React.createElement(DashboardContentV11,{...props,theme:'light',history:emptyHistory(null),retryHistory:()=>{},onResume:()=>{},...extra}));
for(const lang of ['ru','kk','en'] as Language[])for(const theme of ['light','dark'] as const)test('complete localized Dashboard presentation: '+lang+'/'+theme,()=>{
 const content=html({lang,theme});const doc=new JSDOM(content).window.document;
 assert.equal(doc.querySelector('.v11-dashboard')?.getAttribute('data-theme'),theme);
 assert.equal(doc.querySelectorAll('h1').length,1);assert.ok(content.includes(DASHBOARD_COPY[lang].guestTitle));
 assert.doesNotMatch(content,/eq-home-hero|eq-home-link|robot|bg-white|bg-purple|24 XP|12 kN|beam|Схема балки/);
 assert.equal(doc.querySelector('dl'),null);assert.equal(doc.querySelector('progress'),null);
 assert.ok(content.includes('MaterialSwap'));assert.ok(content.includes('PatentCraft'));assert.ok(content.includes('EngiLegal'));
 assert.equal(doc.querySelectorAll('.v11-quest').length,2);
});
test('real account values, saved attempt and quests render without illustrative problem or duplicate current item',()=>{
 const content=html({authenticated:true,userId:'user-id',account,gamificationStatus:'ready',history:{ownerId:'user-id',status:'ready',chats:[chat,{...chat,id:'second',title:'Older work'}],attempt:'Actual student text: F = 7 N',previewStatus:'ready'}});const doc=new JSDOM(content).window.document;
 assert.ok(content.includes('37'));assert.ok(content.includes('F = 7 N'));assert.equal(doc.querySelectorAll('.v11-work-row').length,1);
 assert.equal(doc.querySelectorAll('.v11-quest').length,2);
 assert.ok(!Array.from(doc.querySelectorAll('.v11-quest h3'),(element:Element)=>element.textContent).includes(QUESTS.first_contact.name));
 assert.doesNotMatch(content,/12 kN|1\.5 m|4 m/);assert.equal(doc.querySelector('blockquote')?.textContent,'Actual student text: F = 7 N');
});
test('loading, failed reads and new-user states never invent work or account numbers',()=>{
 const loading=html({authenticated:true,userId:'u',accountLoading:true,history:emptyHistory('u')});assert.ok(loading.includes('aria-busy="true"'));assert.doesNotMatch(loading,/<dl>/);
 const failed=html({authenticated:true,userId:'u',gamificationStatus:'error',history:{...emptyHistory('u'),status:'error'}});assert.ok(failed.includes(DASHBOARD_COPY.ru.historyError));assert.ok(failed.includes(DASHBOARD_COPY.ru.accountError));assert.doesNotMatch(failed,/<dl>|<blockquote>|Нет сохранённой работы/);
 const fresh=html({authenticated:true,userId:'user-id',account,gamificationStatus:'ready',quests:{},history:{...emptyHistory('u'),status:'ready'}});assert.ok(fresh.includes(DASHBOARD_COPY.ru.freshTitle));assert.ok(fresh.includes(DASHBOARD_COPY.ru.questEmpty));assert.doesNotMatch(fresh,/<blockquote>/);
});
test('saved-chat handoff uses the existing user-scoped Tutor key; denied storage does not open the wrong chat',()=>{
 let key='',value='',destination='';assert.equal(resumeChat({setItem:(k,v)=>{key=k;value=v;}},'user-id',chat,(tab,module)=>{destination=tab+'/'+module;}),true);
 assert.equal(key,'engineerus:ai:active-chat:user-id');assert.equal(value,'saved-id');assert.equal(destination,'ai/material');
 assert.equal(resumeChat({setItem:()=>{throw Error('denied');}},'user-id',chat,()=>{throw Error('must not navigate');}),false);
});
test('history ordering is immutable and previews only student attempts, never the assistant solution',()=>{
 const items=[{...chat,id:'old',updatedAt:'2026-01-01'},chat];assert.equal(orderChats(items)[0].id,'saved-id');assert.equal(items[0].id,'old');
 assert.equal(latestAttempt([{id:'a',sender:'ai',text:'Full solution',module:'tutor',timestamp:'2026-12-13'},{id:'u',sender:'user',text:'My attempt',module:'tutor',timestamp:'2026-12-12'}]),'My attempt');
 assert.equal(latestAttempt([]),'');
});
test('legacy Dashboard stays byte-identical inside the default branch; no new runtime enters production entry',()=>{
 const app=read('src/App.tsx');
 const legacy=(source:string)=>source.slice(source.indexOf('<div className="space-y-4 sm:space-y-6 animate-fade-in">'),source.indexOf('        <Suspense fallback={<LoadingState label={featureLoadingLabel} />}>',source.indexOf('/* Tab Content Routing */'))).replace(/\)\)\}/g,')}');
 assert.equal(createHash('sha256').update(legacy(app).trim()).digest('hex'),'297c0f9f64482a9250e6717287edeb3e529275e089f3bcb7ee5004db89701abb');
 assert.doesNotMatch(read('src/main.tsx'),/DashboardV11|design\/v11/);assert.doesNotMatch(app,/from ['"][^'"]*design\/v11/);
 assert.ok(read('src/design/v11/shell/preview.tsx').includes("import '../dashboard/dashboard.css'"));
 assert.match(read('src/design/v11/dashboard/dashboardData.ts'),/signal:controller.signal/);
 assert.doesNotMatch(read('src/design/v11/dashboard/dashboardData.ts'),/method:\s*['"](?:POST|PATCH|DELETE)/);
});
test('history hook cancels stale-account results and never requests guest data',async()=>{
 const dom=new JSDOM('<div id="root"></div>',{url:'http://localhost/'});const keys=['window','document','IS_REACT_ACT_ENVIRONMENT','fetch'];const saved=new Map(keys.map(key=>[key,Object.getOwnPropertyDescriptor(globalThis,key)]));let requests:Array<{url:string;signal?:AbortSignal}>=[];let resolveOld:(value:Response)=>void=()=>{};let state:any;
 Object.defineProperties(globalThis,{window:{configurable:true,value:dom.window},document:{configurable:true,value:dom.window.document},IS_REACT_ACT_ENVIRONMENT:{configurable:true,value:true},fetch:{configurable:true,value:(url:string,init:RequestInit)=>{requests.push({url,signal:init.signal as AbortSignal});return new Promise<Response>(resolve=>{resolveOld=resolve;});}}});
 function Probe({id}:{id:string|null}){state=useDashboardHistory(id).history;return React.createElement('p',null,state.ownerId||'guest');}
 const root=createRoot(dom.window.document.getElementById('root')!);
 try{await act(async()=>root.render(React.createElement(Probe,{id:null})));assert.equal(requests.length,0);
  await act(async()=>root.render(React.createElement(Probe,{id:'first'})));assert.equal(requests.length,1);
  await act(async()=>root.render(React.createElement(Probe,{id:null})));assert.equal(requests[0].signal?.aborted,true);
  await act(async()=>resolveOld(new Response(JSON.stringify({items:[chat]}),{headers:{'Content-Type':'application/json'}})));
  assert.equal(state.ownerId,null);assert.equal(state.chats.length,0);
 }finally{await act(async()=>root.unmount());dom.window.close();for(const[key,descriptor]of saved){if(descriptor)Object.defineProperty(globalThis,key,descriptor);else Reflect.deleteProperty(globalThis,key);}}
});

test('previous account data is withheld during identity changes; progress errors never recycle old gamification',()=>{
 const previous=html({authenticated:true,userId:'different-owner',account,gamificationStatus:'error',history:{...emptyHistory('different-owner'),status:'ready'}});
 const document=new JSDOM(previous).window.document;assert.equal(document.querySelector('dl'),null);assert.equal(document.querySelector('progress'),null);assert.ok(previous.includes(DASHBOARD_COPY.ru.accountError));
});

test('quest completion uses existing App user projection even before canonical account refresh',()=>{
 const updatedUser={...props.user,id:'user-id',xp:70,completed_quests:['first_contact']};
 const content=html({authenticated:true,userId:'user-id',account:{...account,completed_quests:[]},user:updatedUser,gamificationStatus:'ready',history:{...emptyHistory('user-id'),status:'ready'}});
 const document=new JSDOM(content).window.document;
 assert.ok(!Array.from(document.querySelectorAll('.v11-quest h3'),(element:Element)=>element.textContent).includes(QUESTS.first_contact.name));
 assert.equal(document.querySelector('dl dd')?.textContent,'70');
 assert.equal(document.querySelectorAll('dl dd')[2]?.textContent,'1');
});
