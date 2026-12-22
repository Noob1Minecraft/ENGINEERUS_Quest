import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig, loadEnv, type Plugin} from 'vite';
import {assessBuildConfig, describeProblems} from './src/config/deploymentEnvironment';
import {buildMetaTag, resolveBuildMetadata} from './src/config/buildMetadata';

// Build-time environment guard (Vercel sets VERCEL_ENV for every build): a preview build must point
// at staging services and a production build at production services, otherwise the build fails
// before anything is deployed. Local builds (no VERCEL_ENV) are not restricted.
export function deploymentGuardPlugin(env: Record<string, string | undefined>): Plugin {
  return {
    name: 'engineerus-deployment-guard',
    apply: 'build',
    configResolved() {
      const problems = assessBuildConfig(env.VERCEL_ENV, {apiUrl: env.VITE_API_URL, supabaseUrl: env.VITE_SUPABASE_URL});
      if (problems.length) throw new Error(`Deployment environment mismatch (VERCEL_ENV=${env.VERCEL_ENV}): ${describeProblems(problems)}`);
    },
    transformIndexHtml(html) {
      // Non-sensitive build identity: validated commit id and environment name only.
      return html.replace('</head>', `  ${buildMetaTag(resolveBuildMetadata(env))}\n  </head>`);
    },
  };
}

export default defineConfig(({mode}) => {
  const env = {...loadEnv(mode, process.cwd(), 'VITE_'), ...process.env};
  return {
    plugins: [react(), tailwindcss(), deploymentGuardPlugin(env)],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
