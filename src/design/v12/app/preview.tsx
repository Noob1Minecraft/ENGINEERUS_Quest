import React from 'react';
import { createRoot } from 'react-dom/client';
import '../../../index.css';
import '../tokens.css';
import '../base.css';
import '../components.css';
import '../learning.css';
import './shell.css';
import '../dashboard/dashboard.css';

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
    if (params.get('progress') === '1') (await import('./v12Fixtures')).installProgressFixture();
  }
  // ?theme= overrides the stored preference for this page view only (nothing is written).
  const theme = params.get('theme');
  const initialTheme = theme === 'light' || theme === 'dark' ? theme : undefined;
  const [{ ApplicationChromeV12 }, { AuthProvider }, { RootErrorBoundary }] = await Promise.all([
    import('./ApplicationChromeV12'), import('../../../auth/AuthContext'), import('../../../components/RootErrorBoundary'),
  ]);
  createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <RootErrorBoundary><AuthProvider><ApplicationChromeV12 initialTheme={initialTheme} /></AuthProvider></RootErrorBoundary>
    </React.StrictMode>,
  );
}
void start();
