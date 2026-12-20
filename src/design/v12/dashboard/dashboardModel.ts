/*
 * Pure view-model for the V12 Dashboard. Same data rules as the reviewed V11
 * Dashboard: account data is used only when it belongs to the signed-in user,
 * gamification only when it is ready for that account, and nothing is invented
 * when data is loading, missing or failed.
 */
import type { DashboardChromeProps } from '../../../components/applicationChrome';
import type { GamificationQuest, GamificationState, LocalizedText } from '../../../gamification/gamificationApi';
import type { Language, Quest } from '../../../types';
import type { DashboardHistory, SavedChat } from '../../v11/dashboard/dashboardData';

export const localized = (value: LocalizedText, lang: Language) => value[lang] || value.ru || value.en || '';

/** Existing quest-chain facts → existing destinations (same mapping as V11). */
export const FACT_DESTINATION: Record<string, string> = {
  profile_complete: 'profile', ai_questions: 'ai', learning_quests: 'quests', engimatch: 'engimatch', projects: 'projects',
};

export type ProgressView =
  | { kind: 'guest' }
  | { kind: 'loading' }
  | { kind: 'account-error' }
  | {
    kind: 'ready';
    xp: number;
    level: number;
    completedQuests: number;
    /** Present only when authoritative gamification is ready. */
    levelProgress?: { into: number; needed: number };
    streak?: number;
    gamificationError: boolean;
  };

export type DashboardModel = {
  pending: boolean;
  busy: boolean;
  current?: SavedChat;
  recent: SavedChat[];
  progress: ProgressView;
  gamification: GamificationState | null;
  chain?: GamificationState['quest_chains'][number];
  nextDestination: string | null;
  activeQuests: GamificationQuest[];
  catalogQuests: Quest[];
};

export function buildDashboardModel(props: DashboardChromeProps, history: DashboardHistory): DashboardModel {
  const { authenticated, authLoading, accountLoading, gamificationStatus, quests, userId } = props;
  const account = !authLoading && props.account?.profile.id === userId ? props.account : null;
  const gamification = account && gamificationStatus === 'ready' ? props.gamification : null;
  const pending = authLoading || (authenticated && (accountLoading || gamificationStatus === 'idle'));
  const busy = pending || (authenticated && history.status === 'loading');
  const projectedUser = account && props.user.id === userId ? props.user : null;
  const completedIds = projectedUser?.completed_quests ?? account?.completed_quests ?? [];

  const current = authenticated ? history.chats[0] : undefined;
  const recent = authenticated ? history.chats.slice(1, 5) : [];

  let progress: ProgressView;
  if (!authenticated) progress = { kind: 'guest' };
  else if (pending) progress = { kind: 'loading' };
  else if (!account) progress = { kind: 'account-error' };
  else {
    const p = gamification?.progression;
    progress = {
      kind: 'ready',
      xp: p?.total_xp ?? projectedUser?.xp ?? account.progress.total_xp,
      level: p?.level ?? projectedUser?.level ?? account.progress.level,
      completedQuests: completedIds.length,
      levelProgress: p ? { into: p.xp_into_level, needed: p.xp_needed_for_next_level } : undefined,
      streak: gamification ? gamification.streak.current : undefined,
      gamificationError: gamificationStatus === 'error',
    };
  }

  const chain = gamification?.quest_chains.find(item => item.next_step) ?? undefined;
  const nextDestination = chain?.next_step ? FACT_DESTINATION[chain.next_step.fact] ?? null : null;
  const activeQuests = gamification ? [...gamification.daily_quests, ...gamification.weekly_quests].filter(quest => quest.status === 'in_progress').slice(0, 3) : [];
  const catalogQuests = Object.values(quests).filter(quest => !completedIds.includes(quest.id)).slice(0, Math.max(0, 3 - activeQuests.length));

  return { pending, busy, current, recent, progress, gamification, chain, nextDestination, activeQuests, catalogQuests };
}
