import {StrictMode} from 'react';
import {createRoot, type Root} from 'react-dom/client';
import {Analytics} from '@vercel/analytics/react';
import App from './App.tsx';
import './index.css';
import {AuthProvider} from './auth/AuthContext';
import {RootErrorBoundary} from './components/RootErrorBoundary';
import {browserPreferenceStore, resolveUiMode, resolveUiRollout} from './uiMode';
import {deploymentConfigError} from './config/deploymentGuard';

// Fail closed: the build's services do not belong to this host's environment (see
// src/config/deploymentEnvironment.ts). No Supabase client exists and no API request is made.
function renderDeploymentNotice(root: Root): void {
  root.render(
    <main role="alert" style={{maxWidth: 560, margin: '15vh auto', padding: 24, fontFamily: 'system-ui, sans-serif', lineHeight: 1.5}}>
      <h1 style={{fontSize: 22}}>Engineerus Quest</h1>
      <p lang="ru">Эта версия сайта настроена для другой среды и отключена. Откройте equest.kz.</p>
      <p lang="kk">Сайттың бұл нұсқасы басқа ортаға бапталған және өшірілген. equest.kz сайтын ашыңыз.</p>
      <p lang="en">This deployment is configured for a different environment and has been disabled. Please open equest.kz.</p>
    </main>,
  );
}

function renderLegacy(root: Root): void {
  root.render(
    <StrictMode>
      <RootErrorBoundary>
        <AuthProvider>
          <App />
        </AuthProvider>
        <Analytics />
      </RootErrorBoundary>
    </StrictMode>,
  );
}

const root = createRoot(document.getElementById('root')!);
const uiMode = resolveUiMode(
  resolveUiRollout(import.meta.env?.VITE_UI_MODE),
  window.location.search,
  browserPreferenceStore(),
);

if (deploymentConfigError) {
  console.error(`Deployment configuration mismatch: ${deploymentConfigError}`);
  renderDeploymentNotice(root);
} else if (uiMode === 'v12') {
  // Lazy chunk: the V12 shell, pages and CSS are downloaded only in V12 mode. If the chunk cannot
  // load (network, stale deployment), the legacy UI is shown instead of a blank page.
  import('./design/v12/app/v12Entry')
    .then(({renderV12}) => renderV12(root))
    .catch(() => renderLegacy(root));
} else {
  renderLegacy(root);
}
