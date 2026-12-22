import React from 'react';
import { createRoot } from 'react-dom/client';
import '../../../index.css';
import '../fonts.css';
import '../tokens.css';
import './shell.css';
import '../dashboard/dashboard.css';
// No App/Auth/Supabase initialization in a production build or on a non-local host.
const local = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
if (!import.meta.env.DEV || !local) throw new Error('P1 preview is development-only on localhost');
async function start() {
  const params = new URLSearchParams(location.search); const fixture = params.get('fixture');
  if (fixture === 'guest' || fixture === 'user' || fixture === 'admin') {
    const language = params.get('lang');
    await (await import('./qaFixtures')).installQaFixtures(fixture, language === 'kk' || language === 'en' ? language : 'ru');
  }
  const [{ ApplicationChromeV11 }, { AuthProvider }, { RootErrorBoundary }] = await Promise.all([
    import('./ApplicationChromeV11'), import('../../../auth/AuthContext'), import('../../../components/RootErrorBoundary'),
  ]);
  createRoot(document.getElementById('root')!).render(<React.StrictMode><RootErrorBoundary><AuthProvider><ApplicationChromeV11/></AuthProvider></RootErrorBoundary></React.StrictMode>);
}
void start();
