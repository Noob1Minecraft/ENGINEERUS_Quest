// Production entry for the V12 redesign. Loaded only through a dynamic import from src/main.tsx when
// the UI flag selects V12, so legacy visitors never download this chunk or its CSS.
// It must never import QA fixtures (qaFixtures / v12Fixtures); those stay in the DEV preview.
import React, { StrictMode } from 'react';
import type { Root } from 'react-dom/client';
import { Analytics } from '@vercel/analytics/react';
import '../tokens.css';
import '../base.css';
import '../components.css';
import '../learning.css';
import './shell.css';
import '../dashboard/dashboard.css';
import './pages.css';
import '../quests/quests.css';
import '../learning/learning-page.css';
import '../tutor/tutor.css';
import '../library/library.css';
import '../collab/collab.css';
import '../chat/chat.css';
import '../profile/profile.css';
import '../auth/auth.css';
import '../admin/admin.css';
import { AuthProvider } from '../../../auth/AuthContext';
import { RootErrorBoundary } from '../../../components/RootErrorBoundary';
import { ErrorFallbackV12 } from '../auth/AuthDialogsV12';
import { ApplicationChromeV12 } from './ApplicationChromeV12';
import { readStoredTheme } from './ShellContext';

export function renderV12(root: Root): void {
  root.render(
    <StrictMode>
      <RootErrorBoundary renderFallback={(props) => <ErrorFallbackV12 {...props} theme={readStoredTheme()} />}>
        <AuthProvider>
          <ApplicationChromeV12 />
        </AuthProvider>
        <Analytics />
      </RootErrorBoundary>
    </StrictMode>,
  );
}
