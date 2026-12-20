import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {JSDOM} from 'jsdom';
import {reviewMode,REVIEW_LABELS} from '../src/design/v11/shell/reviewMode';
import {FIXTURE_COPY} from '../src/design/v11/shell/fixtureCopy';
import {DashboardContentV11} from '../src/design/v11/dashboard/DashboardV11';
import {emptyHistory} from '../src/design/v11/dashboard/dashboardData';
import {DASHBOARD_COPY} from '../src/design/v11/dashboard/dashboardCopy';
import type {DashboardChromeProps} from '../src/components/applicationChrome';
test('mock/debug disclosure requires an explicit fixture on localhost DEV; debug is separately opt-in',()=>{
 for(const hostname of ['localhost','127.0.0.1','[::1]']){
  assert.deepEqual(reviewMode(true,hostname,'?fixture=user'),{mock:true,debug:false});
  assert.deepEqual(reviewMode(true,hostname,'?fixture=user&debug=1'),{mock:true,debug:true});
  assert.deepEqual(reviewMode(false,hostname,'?fixture=admin&debug=1'),{mock:false,debug:false});
 }
 for(const search of ['?debug=1','?fixture=invalid&debug=1','']) assert.deepEqual(reviewMode(true,'localhost',search),{mock:false,debug:false});
 assert.deepEqual(reviewMode(true,'equest.kz','?fixture=admin&debug=1'),{mock:false,debug:false});
 assert.equal(reviewMode(true,'localhost','?fixture=user&debug=true').debug,false);
});
test('review fixtures use localized natural text instead of technical QA labels',()=>{
 for(const language of ['ru','kk','en'] as const){
  assert.doesNotMatch(JSON.stringify(FIXTURE_COPY[language]),/QA|synthetic|static hint|saved Tutor history/);
  assert.ok(FIXTURE_COPY[language].attempt.length>60);
 }
 assert.match(FIXTURE_COPY.ru.attempt,/уравнения равновесия/);
 assert.match(FIXTURE_COPY.ru.current,/Реакции опор/);
 assert.match(FIXTURE_COPY.kk.attempt,/тепе-теңдік/);
});
test('mock Dashboard never labels synthetic figures as real account data; goal and next action remain one group',()=>{
 const base:DashboardChromeProps={user:{id:'guest',username:'Guest',xp:0,level:1,streak:0,completed_quests:[],achievements:[],requests_count:0,material_count:0,patent_count:0,modules_used:[],preferred_lang:'ru'},lang:'ru',authenticated:false,userId:null,authLoading:false,account:null,accountLoading:false,gamification:null,gamificationStatus:'idle',quests:{},betaParticipant:null,betaStatus:'idle',betaCompleting:false,onNavigate:()=>{},onRequireAuth:()=>{},onRetryOnboarding:()=>{},onCompleteOnboarding:()=>{}};
 for(const language of ['ru','kk','en'] as const){
  const html=renderToStaticMarkup(React.createElement(DashboardContentV11,{...base,lang:language,mockPreview:true,theme:'light',history:emptyHistory(null),retryHistory:()=>{},onResume:()=>{}}));
  const document=new JSDOM(html).window.document;
  assert.ok(html.includes(REVIEW_LABELS[language].detail));
  assert.ok(!document.querySelector('.v11-dashboard-heading')?.textContent?.includes(DASHBOARD_COPY[language].localData));
  assert.ok(document.querySelector('.v11-learning-focus .v11-learning-next'));
  assert.equal(document.querySelectorAll('dl').length,0);
 }
});
