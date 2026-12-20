import {StrictMode} from 'react';
import {createRoot, type Root} from 'react-dom/client';
import {Analytics} from '@vercel/analytics/react';
import App from './App.tsx';
import './index.css';
import {AuthProvider} from './auth/AuthContext';
import {RootErrorBoundary} from './components/RootErrorBoundary';
import {browserPreferenceStore, resolveUiMode, resolveUiRollout} from './uiMode';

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

if (uiMode === 'v12') {
  // Lazy chunk: the V12 shell, pages and CSS are downloaded only in V12 mode. If the chunk cannot
  // load (network, stale deployment), the legacy UI is shown instead of a blank page.
  import('./design/v12/app/v12Entry')
    .then(({renderV12}) => renderV12(root))
    .catch(() => renderLegacy(root));
} else {
  renderLegacy(root);
}
