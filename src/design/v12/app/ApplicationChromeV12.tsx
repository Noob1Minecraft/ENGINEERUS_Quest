import React, { useMemo } from 'react';
import App from '../../../App';
import type { ApplicationChrome } from '../../../components/applicationChrome';
import { DashboardV12 } from '../dashboard/DashboardV12';
import { LearningV12 } from '../learning/LearningV12';
import { QuestsV12 } from '../quests/QuestsV12';
import { TutorV12 } from '../tutor/TutorV12';
import { ImagesV12, LibraryV12 } from '../library/LibraryV12';
import { ProjectsV12, RecruitmentV12, RequestsV12 } from '../collab/ProjectsV12';
import { EngiMatchV12 } from '../collab/EngiMatchV12';
import { MessagesV12 } from '../chat/MessagesV12';
import { ProfileV12 } from '../profile/ProfileV12';
import { LeaderboardV12 } from '../profile/LeaderboardV12';
import { AuthDialogV12, FeedbackDialogV12 } from '../auth/AuthDialogsV12';
import { AdminGateV12, AdminV12 } from '../admin/AdminV12';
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
