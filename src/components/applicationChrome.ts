import type { ComponentProps, ComponentType, PropsWithChildren } from 'react';
import type { Header } from './Header';
import type { AppSidebar } from './AppSidebar';
import type { BottomNav } from './BottomNav';

import type { CanonicalUser, Language, Quest, UserProfile } from '../types';
import type { GamificationState } from '../gamification/gamificationApi';
import type { BetaParticipant } from '../beta/betaApi';
export type DashboardChromeProps = {
 user: UserProfile; lang: Language; authenticated: boolean; userId: string | null; authLoading: boolean; account: CanonicalUser | null; accountLoading: boolean;
 gamification: GamificationState | null; gamificationStatus: 'idle'|'loading'|'ready'|'error'; quests: Record<string,Quest>;
 betaParticipant: BetaParticipant | null; betaStatus: 'idle'|'loading'|'ready'|'error'; betaCompleting: boolean;
 onNavigate: (tab:string,module?:string)=>void; onRequireAuth:()=>void; onRetryOnboarding:()=>void; onCompleteOnboarding:()=>void;
};
// Presentation slots only: no routes, auth decisions, data fetching or module state.
export type ChromeHeaderProps = ComponentProps<typeof Header> & { authLoading?: boolean; accountLoading?: boolean };
export type ChromeSidebarProps = ComponentProps<typeof AppSidebar> & { authenticated?: boolean };
export type ChromeBottomNavProps = ComponentProps<typeof BottomNav> & { authenticated?: boolean };
export type ApplicationChrome = {
  Dashboard?: ComponentType<DashboardChromeProps>;
  Header: ComponentType<ChromeHeaderProps>;
  Sidebar: ComponentType<ChromeSidebarProps>;
  BottomNav: ComponentType<ChromeBottomNavProps>;
  Footer: ComponentType<PropsWithChildren>;
  theme: 'light' | 'dark';
};
