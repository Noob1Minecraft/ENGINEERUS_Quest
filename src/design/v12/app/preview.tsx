import React from 'react';
import { createRoot } from 'react-dom/client';
import '../../../index.css';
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

// DEV-only, localhost-only entry for the V12 shell. Production builds and the
// default "/" entry never import it; App is unchanged and owns all behaviour.
const local = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
if (!import.meta.env.DEV || !local) throw new Error('V12 app preview is development-only on localhost');

async function start() {
  const params = new URLSearchParams(window.location.search);
  const fixture = params.get('fixture');
  if (fixture === 'guest' || fixture === 'user' || fixture === 'admin') {
    const language = params.get('lang');
    // Existing localhost-only QA fixtures (synthetic data, blocked external network).
    await (await import('../../v11/shell/qaFixtures')).installQaFixtures(fixture, language === 'kk' || language === 'en' ? language : 'ru');
    const overlays = await import('./v12Fixtures');
    if (params.get('progress') === '1') overlays.installProgressFixture();
    const questMode = params.get('quests');
    if (questMode && ['progress', 'done', 'empty', 'claimfail'].includes(questMode)) overlays.installQuestFixture(questMode);
    const fixtureLanguage = language === 'kk' || language === 'en' ? language : 'ru';
    if (params.get('tutor') === 'demo') overlays.installTutorFixture(fixtureLanguage, { attachFail: params.get('attach') === 'fail' });
    if (params.get('saved') === 'demo' && fixture !== 'guest') await overlays.installSavedNotesFixture(fixtureLanguage);
    const libraryMode = params.get('library');
    if (libraryMode && ['demo', 'empty', 'fail', 'slow'].includes(libraryMode)) overlays.installLibraryFixture(fixtureLanguage, libraryMode);
    const collabMode = params.get('collab');
    if (collabMode && ['demo', 'empty', 'fail', 'slow'].includes(collabMode)) overlays.installCollabFixture(fixtureLanguage, collabMode);
    const chatMode = params.get('chat');
    if (chatMode && ['demo', 'empty', 'fail', 'slow'].includes(chatMode)) overlays.installChatFixture(fixtureLanguage, chatMode);
    const profileMode = params.get('profile');
    if (profileMode && ['demo', 'empty', 'fail', 'slow', 'statsfail'].includes(profileMode)) overlays.installProfileFixture(fixtureLanguage, profileMode);
    if (params.get('auth') === 'demo') await overlays.installAuthFixture();
    if (params.get('feedback') === 'fail') overlays.installFeedbackFailure();
    const adminMode = params.get('admin');
    if (adminMode && ['demo', 'empty', 'fail', 'slow', 'accessfail', 'accessslow'].includes(adminMode)) overlays.installAdminFixture(fixtureLanguage, adminMode, fixture);
  }
  // ?theme= overrides the stored preference for this page view only (nothing is written).
  const theme = params.get('theme');
  const initialTheme = theme === 'light' || theme === 'dark' ? theme : undefined;
  const [{ ApplicationChromeV12 }, { AuthProvider }, { RootErrorBoundary }, { ErrorFallbackV12 }, { readStoredTheme }] = await Promise.all([
    import('./ApplicationChromeV12'), import('../../../auth/AuthContext'), import('../../../components/RootErrorBoundary'),
    import('../auth/AuthDialogsV12'), import('./ShellContext'),
  ]);
  // ?crash=1 renders a component that throws, to review the V12 root error fallback (localhost DEV only).
  const Crash = () => { throw new Error('Synthetic render failure (V12 preview)'); };
  createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <RootErrorBoundary renderFallback={props => <ErrorFallbackV12 {...props} theme={initialTheme ?? readStoredTheme()} />}>
        {params.get('crash') === '1' ? <Crash /> : <AuthProvider><ApplicationChromeV12 initialTheme={initialTheme} /></AuthProvider>}
      </RootErrorBoundary>
    </React.StrictMode>,
  );
}
void start();
