/*
 * Pure view-model for the V12 Quests page.
 *
 * Quest actions reproduce the legacy QuestsTab exactly (src/components/QuestsTab.tsx):
 *   first_contact  → open AI Tutor (tutor mode)
 *   material_scout → open AI Tutor (MaterialSwap)
 *   module_explorer→ open AI Tutor (tutor mode)
 *   xp_hunter      → claim when XP ≥ 100, otherwise open AI Tutor
 *   streak_master  → claim when streak ≥ 3, otherwise show the requirement
 *   any other id   → claim (server validates)
 * Completion comes only from the account's completed_quests. Progress numbers
 * come only from real account fields (xp, streak, modules_used); nothing is
 * estimated. Claims and navigation go through the existing App handlers.
 */
import type { Language, Quest, UserProfile } from '../../../types';

export type QuestStatus = 'completed' | 'claimable' | 'active' | 'available' | 'signin';
export type QuestAction =
  | { kind: 'navigate'; tab: string; module?: string }
  | { kind: 'claim' }
  | { kind: 'none' };

export type QuestView = {
  id: string;
  title: string;
  description: string;
  rewardLabel: string;
  xp: number;
  status: QuestStatus;
  action: QuestAction;
  /** Only for quests whose requirement is a real account number. */
  progress?: { current: number; target: number; unit: 'xp' | 'days' | 'modules' };
  /** True when the action needs a signed-in account (claims). */
  needsAuth: boolean;
};

export const XP_HUNTER_TARGET = 100;
export const STREAK_TARGET = 3;
export const MODULES_TARGET = 5;

const pick = (lang: Language, ru: string, kk: string, en: string) => (lang === 'kk' ? kk : lang === 'en' ? en : ru);

export function questAction(id: string, user: UserProfile): QuestAction {
  switch (id) {
    case 'first_contact': return { kind: 'navigate', tab: 'ai', module: 'tutor' };
    case 'material_scout': return { kind: 'navigate', tab: 'ai', module: 'material' };
    case 'module_explorer': return { kind: 'navigate', tab: 'ai', module: 'tutor' };
    case 'xp_hunter': return user.xp >= XP_HUNTER_TARGET ? { kind: 'claim' } : { kind: 'navigate', tab: 'ai', module: 'tutor' };
    case 'streak_master': return user.streak >= STREAK_TARGET ? { kind: 'claim' } : { kind: 'none' };
    default: return { kind: 'claim' };
  }
}

function questProgress(id: string, user: UserProfile): QuestView['progress'] {
  if (id === 'xp_hunter') return { current: Math.min(user.xp, XP_HUNTER_TARGET), target: XP_HUNTER_TARGET, unit: 'xp' };
  if (id === 'streak_master') return { current: Math.min(user.streak, STREAK_TARGET), target: STREAK_TARGET, unit: 'days' };
  if (id === 'module_explorer') return { current: Math.min((user.modules_used ?? []).length, MODULES_TARGET), target: MODULES_TARGET, unit: 'modules' };
  return undefined;
}

const ORDER: Record<QuestStatus, number> = { claimable: 0, active: 1, available: 2, signin: 3, completed: 4 };

export function buildQuestViews(quests: Record<string, Quest>, user: UserProfile, lang: Language, authenticated: boolean): QuestView[] {
  const views = Object.values(quests).map((quest): QuestView => {
    const completed = authenticated && user.completed_quests.includes(quest.id);
    const action = questAction(quest.id, user);
    const progress = authenticated && !completed ? questProgress(quest.id, user) : undefined;
    let status: QuestStatus;
    if (completed) status = 'completed';
    else if (!authenticated) status = 'signin';
    else if (action.kind === 'claim') status = 'claimable';
    else if (progress && progress.current > 0) status = 'active';
    else status = 'available';
    return {
      id: quest.id,
      title: pick(lang, quest.name, quest.name_kk, quest.name_en),
      description: pick(lang, quest.desc, quest.desc_kk, quest.desc_en),
      rewardLabel: pick(lang, quest.reward, quest.reward_kk, quest.reward_en),
      xp: quest.xp,
      status,
      action: completed ? { kind: 'none' } : action,
      progress,
      needsAuth: action.kind === 'claim',
    };
  });
  // Stable sort keeps the catalogue order within each status.
  return views.map((view, index) => ({ view, index }))
    .sort((a, b) => ORDER[a.view.status] - ORDER[b.view.status] || a.index - b.index)
    .map(entry => entry.view);
}

export type QuestFilter = 'all' | 'open' | 'completed';
export function filterQuests(views: QuestView[], filter: QuestFilter): QuestView[] {
  if (filter === 'completed') return views.filter(view => view.status === 'completed');
  if (filter === 'open') return views.filter(view => view.status !== 'completed');
  return views;
}

export type QuestsPageState =
  | { kind: 'loading' }
  | { kind: 'error' }
  | { kind: 'empty' }
  | { kind: 'ready'; views: QuestView[]; completed: number; total: number };

/** Signed-in quests are loaded from the server; App shows an empty catalogue until /api/quests answers. */
export function questsPageState(props: { quests: Record<string, Quest>; user: UserProfile; lang: Language; authenticated: boolean; authLoading: boolean; accountLoading: boolean; accountReady: boolean }): QuestsPageState {
  const count = Object.keys(props.quests).length;
  if (props.authLoading || (props.authenticated && props.accountLoading && count === 0)) return { kind: 'loading' };
  if (props.authenticated && !props.accountReady && count === 0) return { kind: 'error' };
  if (count === 0) return { kind: 'empty' };
  const views = buildQuestViews(props.quests, props.user, props.lang, props.authenticated);
  return { kind: 'ready', views, completed: views.filter(view => view.status === 'completed').length, total: views.length };
}
