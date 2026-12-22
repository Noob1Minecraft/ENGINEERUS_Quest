// Frontend build metadata (non-sensitive): a validated Git commit id and the Vercel environment name.
// vite.config.ts writes it into index.html as <meta name="engineerus-build" content="commit=…; env=…">.
// Sources: VERCEL_GIT_COMMIT_SHA (Vercel system variable), then GIT_COMMIT_SHA; otherwise "unknown".

const COMMIT_PATTERN = /^[0-9a-f]{7,40}$/u;
const ENVIRONMENTS = new Set(['production', 'preview', 'development']);
export const BUILD_META_NAME = 'engineerus-build';

export type BuildMetadata = { commit: string; env: string };

export function resolveBuildMetadata(env: Record<string, string | undefined>): BuildMetadata {
  const commit = [env.VERCEL_GIT_COMMIT_SHA, env.GIT_COMMIT_SHA]
    .map((value) => (value ?? '').trim().toLowerCase())
    .find((value) => COMMIT_PATTERN.test(value));
  const vercelEnv = (env.VERCEL_ENV ?? '').trim();
  return { commit: commit ? commit.slice(0, 12) : 'unknown', env: ENVIRONMENTS.has(vercelEnv) ? vercelEnv : 'local' };
}

export function buildMetaTag(metadata: BuildMetadata): string {
  return `<meta name="${BUILD_META_NAME}" content="commit=${metadata.commit}; env=${metadata.env}" />`;
}

/** Reads the build metadata back from the served page (for support and QA). */
export function readBuildMetadata(doc: Pick<Document, 'querySelector'> = document): BuildMetadata | null {
  const content = doc.querySelector(`meta[name="${BUILD_META_NAME}"]`)?.getAttribute('content') ?? '';
  const match = /^commit=([0-9a-f]{7,12}|unknown); env=(production|preview|development|local)$/u.exec(content);
  return match ? { commit: match[1], env: match[2] } : null;
}
