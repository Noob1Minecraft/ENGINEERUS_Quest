import React, { lazy, Suspense, useMemo, type ComponentType } from 'react';
import App from '../../../App';
import type { ApplicationChrome } from '../../../components/applicationChrome';
import { DashboardV12 } from '../dashboard/DashboardV12';
import { LearningV12 } from '../learning/LearningV12';
import { QuestsV12 } from '../quests/QuestsV12';
import { AuthDialogV12, FeedbackDialogV12 } from '../auth/AuthDialogsV12';
import { SkeletonList } from '../ui';

/**
 * Heavier pages load on first visit (separate chunks). The shell, Dashboard, Quests, Learning and the
 * dialogs stay eager so the first screen and sign-in never wait. Each lazy page has its own V12
 * skeleton, so App's legacy Suspense fallback is never shown inside V12. Slot identities are created
 * once at module level, so theme changes never remount pages.
 */
/** App keeps <html lang> in sync with the selected language (RU/KK/EN). */
function pageLoadingLabel(): string {
  const lang = typeof document === 'undefined' ? 'ru' : document.documentElement.lang;
  return lang === 'kk' ? 'Бет жүктелуде…' : lang === 'en' ? 'Loading page…' : 'Загружаем страницу…';
}

function lazyPage<P extends object>(load: () => Promise<ComponentType<P>>): ComponentType<P> {
  const Page = lazy(async () => ({ default: await load() }));
  function LazyPage(props: P) {
    return (
      <Suspense fallback={<div className="v12-root v12-page"><SkeletonList rows={4} label={pageLoadingLabel()} /></div>}>
        <Page {...props} />
      </Suspense>
    );
  }
  return LazyPage;
}

const TutorV12 = lazyPage(() => import('../tutor/TutorV12').then((m) => m.TutorV12));
const LibraryV12 = lazyPage(() => import('../library/LibraryV12').then((m) => m.LibraryV12));
const ImagesV12 = lazyPage(() => import('../library/LibraryV12').then((m) => m.ImagesV12));
const ProjectsV12 = lazyPage(() => import('../collab/ProjectsV12').then((m) => m.ProjectsV12));
const RecruitmentV12 = lazyPage(() => import('../collab/ProjectsV12').then((m) => m.RecruitmentV12));
const RequestsV12 = lazyPage(() => import('../collab/ProjectsV12').then((m) => m.RequestsV12));
const EngiMatchV12 = lazyPage(() => import('../collab/EngiMatchV12').then((m) => m.EngiMatchV12));
const MessagesV12 = lazyPage(() => import('../chat/MessagesV12').then((m) => m.MessagesV12));
const ProfileV12 = lazyPage(() => import('../profile/ProfileV12').then((m) => m.ProfileV12));
const LeaderboardV12 = lazyPage(() => import('../profile/LeaderboardV12').then((m) => m.LeaderboardV12));
const AdminV12 = lazyPage(() => import('../admin/AdminV12').then((m) => m.AdminV12));
const AdminGateV12 = lazyPage(() => import('../admin/AdminV12').then((m) => m.AdminGateV12));
import { ShellProvider, useShell } from './ShellContext';
import { BottomNavV12, FooterV12, HeaderV12, SidebarV12 } from './ShellV12';

/**
 * Supplies V12 presentation slots to the unchanged App. App keeps all state,
 * providers, data loading, permissions and handlers. The theme only changes
 * attributes on the wrapper; component identities stay stable, so switching
 * theme never remounts App or loses Tutor drafts.
 */
function Bridge() {
  const { theme } = useShell();
  const chrome = useMemo<ApplicationChrome>(() => ({
    Dashboard: DashboardV12,
    Quests: QuestsV12,
    Learning: LearningV12,
    Tutor: TutorV12,
    Library: LibraryV12,
    LibraryImages: ImagesV12,
    Projects: ProjectsV12,
    ProjectRecruitment: RecruitmentV12,
    ProjectRequests: RequestsV12,
    EngiMatch: EngiMatchV12,
    Messages: MessagesV12,
    Profile: ProfileV12,
    Leaderboard: LeaderboardV12,
    AuthDialog: AuthDialogV12,
    FeedbackDialog: FeedbackDialogV12,
    Admin: AdminV12,
    AdminGate: AdminGateV12,
    Header: HeaderV12,
    Sidebar: SidebarV12,
    BottomNav: BottomNavV12,
    Footer: FooterV12,
    theme,
  }), [theme]);
  return (
    <div className="v12-app" data-eq-v12="" data-theme={theme}>
      <App chrome={chrome} />
    </div>
  );
}

export function ApplicationChromeV12({ initialTheme }: { initialTheme?: 'light' | 'dark' }) {
  return <ShellProvider initialTheme={initialTheme}><Bridge /></ShellProvider>;
}
