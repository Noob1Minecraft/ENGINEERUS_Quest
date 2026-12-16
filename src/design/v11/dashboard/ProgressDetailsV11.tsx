import React from 'react';
import type { Language } from '../../../types';
import type { GamificationState, LocalizedText } from '../../../gamification/gamificationApi';
import { DASHBOARD_COPY } from './dashboardCopy';
export function ProgressDetailsV11({state,lang,onNavigate}:{state:GamificationState;lang:Language;onNavigate:(tab:string)=>void}) {
 const c=DASHBOARD_COPY[lang];const text=(value:LocalizedText)=>value[lang]||value.ru||value.en||'';
 const destination=(fact:string)=>({profile_complete:'profile',ai_questions:'ai',learning_quests:'quests',engimatch:'engimatch',projects:'projects'}[fact]);
 return <details className="v11-rewards"><summary>{c.rewards}</summary>
 <dl><div><dt>{c.streak}</dt><dd>{state.streak.current}</dd></div><div><dt>{c.longest}</dt><dd>{state.streak.longest}</dd></div></dl>
 {[{label:c.daily,items:state.daily_quests},{label:c.weekly,items:state.weekly_quests}].map(group=><section key={group.label}><h3>{group.label}</h3>{group.items.length?<ul>{group.items.map(item=><li key={item.id}><strong>{text(item.name)}</strong><p>{text(item.description)}</p><small>{item.progress.current} / {item.progress.target} · {item.xp_reward} XP</small></li>)}</ul>:<p>{c.questEmpty}</p>}</section>)}
 <section><h3>{c.achievements}</h3>{state.achievements.length?<ul>{state.achievements.map(item=><li key={item.slug}><strong>{text(item.name)}</strong><p>{text(item.description)}</p><small>{item.earned_at?c.earnedState:c.locked} · {item.xp_reward} XP</small></li>)}</ul>:<p>{c.noRewards}</p>}</section>
 <section><h3>{c.skills}</h3>{state.skills.length?<ul>{state.skills.map(item=><li key={item.skill_id}>{text(item.name)} · {item.skill_xp} XP</li>)}</ul>:<p>{c.progressEmpty}</p>}</section>
 <section><h3>{c.chains}</h3>{state.quest_chains.length?<ul>{state.quest_chains.map(chain=><li key={chain.slug}><strong>{text(chain.name)}</strong><p>{chain.completed_steps} / {chain.steps.length}</p><ol>{chain.steps.map(step=><li key={step.id}>{text(step.name)}</li>)}</ol>{chain.next_step&&destination(chain.next_step.fact)&&<button type="button" className="v11-text-action" onClick={()=>onNavigate(destination(chain.next_step!.fact)!)}>{text(chain.next_step.name)}</button>}</li>)}</ul>:<p>{c.noGoal}</p>}</section>
 <p>{c.tutorialNote}</p></details>;
}
