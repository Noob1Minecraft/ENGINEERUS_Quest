import type { ComponentProps, ComponentType, PropsWithChildren, ReactNode } from 'react';
import type { Header } from './Header';
import type { AppSidebar } from './AppSidebar';
import type { BottomNav } from './BottomNav';

import type { CanonicalUser, Language, Quest, UserProfile } from '../types';
import type { GamificationState } from '../gamification/gamificationApi';
import type { BetaParticipant } from '../beta/betaApi';
import type { TutorController } from './tutorController';
import type { DocumentsController, ImagesController } from './libraryController';
import type { EngiMatchController, ProjectsController, RecruitmentController, RequestsController } from './collabController';
import type { ChatController } from './chatController';
import type { LeaderboardController, ProfileController } from './profileController';
import type { AuthController, FeedbackController } from './authController';
import type { AdminController, AdminGateState } from './adminController';
export type DashboardChromeProps = {
 user: UserProfile; lang: Language; authenticated: boolean; userId: string | null; authLoading: boolean; account: CanonicalUser | null; accountLoading: boolean;
 gamification: GamificationState | null; gamificationStatus: 'idle'|'loading'|'ready'|'error'; quests: Record<string,Quest>;
 betaParticipant: BetaParticipant | null; betaStatus: 'idle'|'loading'|'ready'|'error'; betaCompleting: boolean;
 onNavigate: (tab:string,module?:string)=>void; onRequireAuth:()=>void; onRetryOnboarding:()=>void; onCompleteOnboarding:()=>void;
};
/** V12 Quests page: existing quest catalogue, account progress, gamification and the existing claim/navigation handlers. */
export type QuestsChromeProps = {
 user: UserProfile; lang: Language; authenticated: boolean; authLoading: boolean; accountLoading: boolean; account: CanonicalUser | null;
 quests: Record<string, Quest>; gamification: GamificationState | null; gamificationStatus: 'idle'|'loading'|'ready'|'error';
 onCompleteQuest: (questId: string) => Promise<void>; onNavigate: (tab: string, module?: string) => void; onRequireAuth: () => void;
};
/** V12 AI Tutor presentation: renders the existing AIAssistantTab state and handlers (controller). */
/** V12 Documents & Images presentation: renders DocumentsTab / ImagesPanel state and handlers. */
export type LibraryChromeProps = { controller: DocumentsController; images: ReactNode };
export type LibraryImagesChromeProps = { controller: ImagesController };
/** V12 standalone EngiMatch; onNavigate is App's existing navigation (e.g. to the Tutor's EngiMatch module). */
export type EngiMatchChromeProps = { controller: EngiMatchController; onNavigate: (tab: string, module?: string) => void };
export type TutorChromeProps = { controller: TutorController; onNavigate: (tab: string, module?: string) => void; onRequireAuth: () => void };
/** V12 Learning & books page: static roadmap and verified book list; navigation only. */
export type LearningChromeProps = { lang: Language; onNavigate: (tab: string, module?: string) => void };
// Presentation slots only: no routes, auth decisions, data fetching or module state.
export type ChromeHeaderProps = ComponentProps<typeof Header> & { authLoading?: boolean; accountLoading?: boolean };
export type ChromeSidebarProps = ComponentProps<typeof AppSidebar> & { authenticated?: boolean };
export type ChromeBottomNavProps = ComponentProps<typeof BottomNav> & { authenticated?: boolean };
export type ApplicationChrome = {
  Dashboard?: ComponentType<DashboardChromeProps>;
  Quests?: ComponentType<QuestsChromeProps>;
  Learning?: ComponentType<LearningChromeProps>;
  Tutor?: ComponentType<TutorChromeProps>;
  Library?: ComponentType<LibraryChromeProps>;
  LibraryImages?: ComponentType<LibraryImagesChromeProps>;
  Projects?: ComponentType<{ controller: ProjectsController }>;
  ProjectRecruitment?: ComponentType<{ controller: RecruitmentController }>;
  ProjectRequests?: ComponentType<{ controller: RequestsController }>;
  EngiMatch?: ComponentType<EngiMatchChromeProps>;
  Messages?: ComponentType<{ controller: ChatController }>;
  Profile?: ComponentType<{ controller: ProfileController; gamification: GamificationState | null; gamificationStatus: 'idle' | 'loading' | 'ready' | 'error'; onNavigate: (tab: string) => void }>;
  Leaderboard?: ComponentType<{ controller: LeaderboardController; authenticated: boolean; onRequireAuth: () => void }>;
  AuthDialog?: ComponentType<{ controller: AuthController }>;
  FeedbackDialog?: ComponentType<{ controller: FeedbackController }>;
  Admin?: ComponentType<{ controller: AdminController }>;
  AdminGate?: ComponentType<{ state: AdminGateState; lang: Language; onSignIn: () => void; onRetry: () => void }>;
  Header: ComponentType<ChromeHeaderProps>;
  Sidebar: ComponentType<ChromeSidebarProps>;
  BottomNav: ComponentType<ChromeBottomNavProps>;
  Footer: ComponentType<PropsWithChildren>;
  theme: 'light' | 'dark';
};
