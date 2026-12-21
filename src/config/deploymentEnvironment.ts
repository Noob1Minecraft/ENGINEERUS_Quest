// Deployment environment selection (no secrets: public origins and host names only).
//
// Production data must only be reachable from production hosts, and staging services only from
// preview hosts. This module is shared by the Vite build guard (vite.config.ts) and the browser
// runtime guard (src/config/deploymentGuard.ts); vercel.json's host-scoped CSP is a third,
// independent layer. Keep these values in sync with server/security/contentSecurityPolicy.ts
// (tests/deployment-environment.test.ts enforces that).

export const PRODUCTION_SERVICES = Object.freeze({
  api: 'https://api.equest.kz',
  supabase: 'https://gsudtcyoaknehfixaxha.supabase.co',
});

export const STAGING_SERVICES = Object.freeze({
  api: 'https://engineerus-quest-supabase.onrender.com',
  supabase: 'https://avalndchkvkoqxsnrvxm.supabase.co',
});

/** Hosts that serve the production deployment (custom domains and the project's production aliases). */
export const PRODUCTION_HOSTS: readonly string[] = Object.freeze([
  'equest.kz',
  'www.equest.kz',
  'engineerus-quest.vercel.app',
  'engineerus-quest-enginnerus.vercel.app',
]);

/**
 * Every other Vercel URL of this project: branch aliases (engineerus-quest-git-<branch>-enginnerus,
 * including git-main) and per-deployment URLs (engineerus-quest-<hash>-enginnerus). All of them
 * are treated as preview, even when they serve a production build: a production build reached
 * through such a URL fails closed instead of silently using production data from a non-production host.
 */
export const PREVIEW_HOST_PATTERN = /^engineerus-quest-[a-z0-9-]+-enginnerus\.vercel\.app$/u;

export type HostKind = 'production' | 'preview' | 'local' | 'other';
export type ServiceTarget = 'production' | 'staging' | 'none' | 'unknown';

export function classifyHost(hostname: string): HostKind {
  const host = hostname.trim().toLowerCase().replace(/\.$/u, '');
  if (PRODUCTION_HOSTS.includes(host)) return 'production';
  if (PREVIEW_HOST_PATTERN.test(host)) return 'preview';
  if (host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host === '::1' || host.endsWith('.localhost')) return 'local';
  return 'other';
}

function originOf(value: string | undefined): string | null | undefined {
  const text = (value ?? '').trim();
  if (!text) return null; // not configured (same-origin API / Supabase disabled)
  try { return new URL(text).origin; } catch { return undefined; } // malformed
}

/** Which service family a configured URL points at. */
export function serviceTarget(value: string | undefined, service: 'api' | 'supabase'): ServiceTarget {
  const origin = originOf(value);
  if (origin === null) return 'none';
  if (origin === PRODUCTION_SERVICES[service]) return 'production';
  if (origin === STAGING_SERVICES[service]) return 'staging';
  return 'unknown';
}

export type FrontendServiceConfig = { apiUrl?: string; supabaseUrl?: string };
export type EnvironmentProblem = { service: 'api' | 'supabase'; target: ServiceTarget; expected: 'production' | 'staging' };

function check(config: FrontendServiceConfig, expected: 'production' | 'staging'): EnvironmentProblem[] {
  const problems: EnvironmentProblem[] = [];
  for (const service of ['api', 'supabase'] as const) {
    const target = serviceTarget(service === 'api' ? config.apiUrl : config.supabaseUrl, service);
    // 'none' is allowed: it cannot reach either environment (same-origin calls / auth disabled).
    if (target !== 'none' && target !== expected) problems.push({ service, target, expected });
  }
  return problems;
}

/** Runtime rule for the host the page is served from. Local and unrecognised hosts are not restricted here. */
export function assessHostConfig(hostname: string, config: FrontendServiceConfig): { host: HostKind; problems: EnvironmentProblem[] } {
  const host = classifyHost(hostname);
  if (host === 'production') return { host, problems: check(config, 'production') };
  if (host === 'preview') return { host, problems: check(config, 'staging') };
  return { host, problems: [] };
}

/**
 * Build-time rule from Vercel's system variable VERCEL_ENV. Production builds must use production
 * services; preview builds must use staging services. Local builds (no VERCEL_ENV) and `vercel dev`
 * ('development') are not restricted.
 */
export function assessBuildConfig(vercelEnv: string | undefined, config: FrontendServiceConfig): EnvironmentProblem[] {
  if (vercelEnv === 'production') return check(config, 'production');
  if (vercelEnv === 'preview') return check(config, 'staging');
  return [];
}

export function describeProblems(problems: EnvironmentProblem[]): string {
  return problems.map(({ service, target, expected }) => `${service === 'api' ? 'VITE_API_URL' : 'VITE_SUPABASE_URL'} points to ${target} services; ${expected} services are required`).join('; ');
}
