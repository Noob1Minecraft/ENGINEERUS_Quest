import React, { useState } from 'react';
import { ArrowRight, Bot, FileText, Layers, Cpu, ShieldCheck } from 'lucide-react';
import type { DashboardChromeProps } from '../../../components/applicationChrome';
import type { Language } from '../../../types';
import { DASHBOARD_COPY } from './dashboardCopy';
import { resumeChat, useDashboardHistory, type DashboardHistory, type SavedChat } from './dashboardData';
import { ProgressDetailsV11 } from './ProgressDetailsV11';
import { browserReviewMode, REVIEW_LABELS } from '../shell/reviewMode';
import { useThemeV11 } from '../shell/ThemeProviderV11';
const localized = (value: Partial<Record<Language,string>>,lang:Language) => value[lang] || value.ru || value.en || '';
const dateLabel = (value:string,lang:Language) => Number.isFinite(Date.parse(value)) ? new Intl.DateTimeFormat(lang==='kk'?'kk-KZ':lang==='ru'?'ru-KZ':'en-GB',{day:'numeric',month:'short'}).format(new Date(value)) : '';
const moduleLabel = (id:string,lang:Language) => ({material:'MaterialSwap',patent:'PatentCraft',engi_legal:'EngiLegal',engi_match:'EngiMatch'}[id] || (lang==='ru'?'ИИ-Тьютор':lang==='kk'?'ЖИ-Тьютор':'AI Tutor'));
const stepDestination = (fact:string) => ({profile_complete:'profile',ai_questions:'ai',learning_quests:'quests',engimatch:'engimatch',projects:'projects'}[fact] || null);
type ViewProps = DashboardChromeProps & {theme:'light'|'dark';history:DashboardHistory;retryHistory:()=>void;onResume:(chat:SavedChat)=>void;handoffError?:boolean;mockPreview?:boolean};
export function DashboardContentV11(props:ViewProps) {
 const {lang, authenticated,authLoading,account:sourceAccount,accountLoading,gamification:sourceGamification,gamificationStatus,quests,onNavigate,onRequireAuth,history,theme}=props;
 const account=!authLoading&&sourceAccount?.profile.id===props.userId?sourceAccount:null;
 const gamification=account&&gamificationStatus==='ready'?sourceGamification:null;
 const c=DASHBOARD_COPY[lang]; const pending=authLoading || (authenticated && (accountLoading || gamificationStatus==='idle'));
 const current=authenticated?history.chats[0]:undefined;
 const title=current?.title && current.title!=='New conversation'?current.title:c.untitled;
 const projectedUser=account&&props.user.id===props.userId?props.user:null;
 const completedIds=projectedUser?.completed_quests??account?.completed_quests??[];
 const definitions=Object.values(quests).filter(quest=>!completedIds.includes(quest.id)).slice(0,2);
 const chain=gamification?.quest_chains.find(item=>item.next_step); const next=chain?.next_step;
 const nextTab=next?stepDestination(next.fact):'roadmap';
 const questTitle=(quest:typeof definitions[number])=>lang==='kk'?quest.name_kk:lang==='en'?quest.name_en:quest.name;
 const questBody=(quest:typeof definitions[number])=>lang==='kk'?quest.desc_kk:lang==='en'?quest.desc_en:quest.desc;
 const busy=pending || (authenticated && history.status==='loading');
 const progress=gamification?.progression; const completed=completedIds.length;
 return <div data-eq-v11 data-theme={theme} className="v11-dashboard">
  <div className="v11-dashboard-heading"><div><h1>{c.title}</h1><p>{props.mockPreview?REVIEW_LABELS[lang].detail:c.subtitle}</p></div>{!props.mockPreview&&<span className="v11-caption">{authenticated?c.localData:c.guest}</span>}</div>
  <div className="v11-dashboard-grid"><div className="v11-dashboard-primary">
   <section className="v11-current" aria-labelledby="v11-current-title" aria-busy={busy||undefined}>
    <div className="v11-current-heading"><div><span className="v11-caption">{current?moduleLabel(current.module,lang):c.current}</span><h2 id="v11-current-title">{busy?c.loading:current?title:authenticated&&history.status==='error'?c.historyError:authenticated?c.freshTitle:c.guestTitle}</h2></div>{current&&<span className="v11-tag">{c.saved}</span>}</div>
    {busy?<div className="v11-dashboard-loading" role="status">{c.loading}<span/><span/><span/></div>:<div className="v11-work-grid">
     <div className="v11-attempt-preview">{current?<><span className="v11-caption"><FileText aria-hidden="true"/>{c.attempt}</span><blockquote>{history.previewStatus==='loading'?c.loading:history.previewStatus==='error'?c.previewError:history.attempt||c.noAttempt}</blockquote></>:<><Bot aria-hidden="true"/><p>{authenticated&&history.status==='error'?c.historyErrorHelp:authenticated?c.freshBody:c.guestBody}</p></>}</div>
     <div className="v11-current-action"><span className="v11-caption">{c.next}</span><p>{current?c.resumeHelp:c.step1}</p>
      {authenticated&&history.status==='error'&&<div role="alert" className="v11-error"><p>{c.historyError}</p><button type="button" onClick={props.retryHistory}>{c.retry}</button></div>}
      <button type="button" className="v11-primary-action" onClick={()=>current?props.onResume(current):authenticated?onNavigate('ai','tutor'):onRequireAuth()}>{current?c.resume:authenticated?c.start:c.signIn}<ArrowRight aria-hidden="true"/></button>
      {!authenticated&&<button type="button" className="v11-text-action" onClick={()=>onNavigate('ai','tutor')}>{c.openTutor}<ArrowRight aria-hidden="true"/></button>}
      {props.handoffError&&<p role="alert" className="v11-error">{c.handoffError}</p>}
     </div>
    </div>}
   </section>
   <section className="v11-dashboard-section" aria-labelledby="v11-recent-title"><div className="v11-section-heading"><h2 id="v11-recent-title">{c.recent}</h2><button type="button" className="v11-text-action" onClick={()=>onNavigate('ai','tutor')}>{c.allWork}<ArrowRight aria-hidden="true"/></button></div>
    {authenticated&&history.status==='error'?<div className="v11-inline-empty" role="alert">{c.historyError}<button type="button" className="v11-text-action" onClick={props.retryHistory}>{c.retry}</button></div>:busy?<p role="status" className="v11-inline-empty">{c.loading}</p>:history.chats.length>1?history.chats.slice(1,4).map(chat=><button type="button" className="v11-work-row" key={chat.id} onClick={()=>props.onResume(chat)}><FileText aria-hidden="true"/><span><strong>{chat.title==='New conversation'?c.untitled:chat.title}</strong><small>{moduleLabel(chat.module,lang)}</small></span><time dateTime={chat.updatedAt}>{dateLabel(chat.updatedAt,lang)}</time><ArrowRight aria-hidden="true"/></button>):<p className="v11-inline-empty">{authenticated?c.recentEmpty:c.noProgress}</p>}
   </section>
   <section className="v11-dashboard-section" aria-labelledby="v11-quests-title"><div className="v11-section-heading"><h2 id="v11-quests-title">{c.quests}</h2><button type="button" className="v11-text-action" onClick={()=>onNavigate('quests')}>{c.allQuests}<ArrowRight aria-hidden="true"/></button></div><div className="v11-quest-grid">
    {pending?<p role="status" className="v11-inline-empty">{c.loading}</p>:authenticated&&!account?<p className="v11-inline-empty" role="alert">{c.accountError}</p>:definitions.length?definitions.map(quest=><article className="v11-quest" key={quest.id}><h3>{questTitle(quest)}</h3><p>{questBody(quest)}</p><button type="button" className="v11-text-action" onClick={()=>onNavigate('quests')}>{c.openQuest}<ArrowRight aria-hidden="true"/></button></article>):<p className="v11-inline-empty">{c.questEmpty}</p>}
   </div></section>
   <section className="v11-tools" aria-labelledby="v11-tools-title"><div><h2 id="v11-tools-title">{c.tools}</h2><p>{c.toolsHelp}</p></div><div>{[{id:'material',name:'MaterialSwap',Icon:Layers},{id:'patent',name:'PatentCraft',Icon:Cpu},{id:'engi_legal',name:'EngiLegal',Icon:ShieldCheck}].map(({id,name,Icon})=><span className="v11-tool-mode" key={id}><Icon aria-hidden="true"/>{name}</span>)}</div><button type="button" className="v11-text-action" onClick={()=>onNavigate('ai')}>{c.openTutor}<ArrowRight aria-hidden="true"/></button></section>
  </div>
  <aside className="v11-learning-rail" aria-labelledby="v11-learning-title"><h2 id="v11-learning-title">{c.learning}</h2>
   <section className="v11-learning-focus"><span className="v11-caption">{c.goal}</span><h3>{pending?c.loading:gamificationStatus==='error'?c.progressError:next?localized(next.name,lang):c.noGoal}</h3><p>{pending?c.loading:gamificationStatus==='error'?c.progressError:chain?localized(chain.description,lang):authenticated?c.goalEmptyHelp:c.noProgress}</p>
   <div className="v11-learning-next"><span className="v11-caption">{c.next}</span><button type="button" className="v11-text-action" disabled={!nextTab} onClick={()=>{if(nextTab)onNavigate(nextTab);}}>{next?localized(next.name,lang):c.fallbackNext}<ArrowRight aria-hidden="true"/></button></div></section>
   <section className="v11-progress-section"><h3>{c.progress}</h3>{pending?<p role="status">{c.loading}</p>:!authenticated?<p>{c.noProgress}</p>:!account?<p className="v11-error" role="alert">{c.accountError}</p>:<>
     {gamificationStatus==='error'&&<p className="v11-error" role="alert">{c.progressError} {progress?c.stale:''}</p>}
     <dl><div><dt>{c.xp}</dt><dd>{progress?.total_xp??projectedUser?.xp??account.progress.total_xp}</dd></div><div><dt>{c.level}</dt><dd>{progress?.level??projectedUser?.level??account.progress.level}</dd></div><div><dt>{c.completed}</dt><dd>{completed}</dd></div></dl>
     {progress&&<progress value={progress.progress_percent} max={100} aria-label={c.progress}/>}<button type="button" className="v11-text-action" onClick={()=>onNavigate('profile')}>{c.reopen}<ArrowRight aria-hidden="true"/></button>
   </>}</section>
   {!authenticated&&<section className="v11-getting-started"><h3>{c.steps}</h3><ol><li>{c.step1}</li><li>{c.step2}</li><li>{c.step3}</li></ol></section>}
   {authenticated&&props.betaStatus==='loading'&&<p role="status">{c.loading}</p>}
   {authenticated&&props.betaStatus==='error'&&<section role="alert"><p>{c.onboardingError}</p><button type="button" className="v11-text-action" onClick={props.onRetryOnboarding}>{c.retry}</button></section>}
   {authenticated&&props.betaParticipant&&!props.betaParticipant.onboarding_completed_at&&<section><h3>{c.onboarding}</h3><button type="button" className="v11-text-action" onClick={()=>onNavigate('profile')}>{c.reopen}<ArrowRight aria-hidden="true"/></button><button type="button" className="v11-text-action" onClick={()=>onNavigate('ai')}>{c.openTutor}<ArrowRight aria-hidden="true"/></button><button type="button" className="v11-text-action" onClick={()=>onNavigate('quests')}>{c.openQuest}<ArrowRight aria-hidden="true"/></button><button type="button" className="v11-text-action" onClick={()=>onNavigate('projects')}>{c.projects}<ArrowRight aria-hidden="true"/></button><button type="button" className="v11-text-action" disabled={props.betaCompleting} onClick={props.onCompleteOnboarding}>{props.betaCompleting?c.loading:c.completeOnboarding}</button></section>}
   {authenticated&&gamification&&<ProgressDetailsV11 state={gamification} lang={lang} onNavigate={onNavigate}/>}
  </aside></div>
 </div>;
}
export function DashboardV11(props:DashboardChromeProps) {
 const {theme}=useThemeV11();const {history,retry}=useDashboardHistory(props.authenticated?props.userId:null);const [handoffError,setHandoffError]=useState(false);
 const resume=(chat:SavedChat)=>{try{setHandoffError(!props.userId||!resumeChat(window.sessionStorage,props.userId,chat,props.onNavigate));}catch{setHandoffError(true);}};
 return <DashboardContentV11 {...props} theme={theme} history={history} retryHistory={retry} onResume={resume} handoffError={handoffError} mockPreview={browserReviewMode().mock}/>;
}
