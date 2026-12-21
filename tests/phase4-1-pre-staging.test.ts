// Phase 4.1 pre-staging safety fixes: preview isolation, deployment version, own-block listing.
// Local tests only (stubbed repositories, no network). Real hosts and Supabase are NOT exercised.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import express, { type RequestHandler } from 'express';
import {
  PREVIEW_API_ORIGIN, PREVIEW_CSP_VALUE, PREVIEW_SUPABASE_ORIGIN, PRODUCTION_API_ORIGIN, PRODUCTION_CSP_VALUE, PRODUCTION_SUPABASE_ORIGIN,
} from '../server/security/contentSecurityPolicy';
import {
  PREVIEW_HOST_PATTERN, PRODUCTION_HOSTS, PRODUCTION_SERVICES, STAGING_SERVICES,
  assessBuildConfig, assessHostConfig, classifyHost, serviceTarget,
} from '../src/config/deploymentEnvironment';
import { BUILD_META_NAME, buildMetaTag, readBuildMetadata, resolveBuildMetadata } from '../src/config/buildMetadata';
import { deploymentGuardPlugin } from '../vite.config';
import { normalizeCommit, resolveBuildVersion } from '../server/config/version';
import { createHealthRouter } from '../server/routes/health';
import { createDirectChatsRouter } from '../server/routes/directChats';
import { MAX_LISTED_BLOCKS, ownBlocksFromRows, type DirectChatRepository } from '../server/persistence/directChats';
import { PersistenceError } from '../server/persistence/errors';
import { listDirectChatBlocks, type DirectChatFetcher } from '../src/directChat/directChatApi';
import { withServer } from './helpers';

type Rule = { source: string; has?: Array<{ type: string; value: string | { re?: string } }>; headers: Array<{ key: string; value: string }> };
const vercel = JSON.parse(readFileSync(path.resolve('vercel.json'), 'utf8')) as { headers: Rule[] };
const hostMatches = (value: string | { re?: string }, host: string) =>
  typeof value === 'string' ? value === host : typeof value.re === 'string' && new RegExp(value.re, 'u').test(host);
/** Every CSP Vercel would attach for a host (all matching rules apply). */
const cspsFor = (host: string) => vercel.headers
  .filter((rule) => rule.has?.some((condition) => condition.type === 'host' && hostMatches(condition.value, host)))
  .flatMap((rule) => rule.headers.filter((header) => header.key === 'Content-Security-Policy').map((header) => header.value));

const PRODUCTION = ['equest.kz', 'www.equest.kz', 'engineerus-quest.vercel.app', 'engineerus-quest-enginnerus.vercel.app'];
const PREVIEWS = [
  'engineerus-quest-git-main-enginnerus.vercel.app', // main branch alias: no longer production
  'engineerus-quest-git-integration-v12-phase4-1-enginnerus.vercel.app', // branch alias
  'engineerus-quest-git-staging-tutor-guided-pipeline-enginnerus.vercel.app',
  'engineerus-quest-a1b2c3d4e-enginnerus.vercel.app', // per-deployment URL
  'engineerus-quest-k9x8w7v6u-enginnerus.vercel.app',
];
const UNRELATED = [
  'unrelated-project.vercel.app', 'engineerus-quest-git-main-otherteam.vercel.app', 'evil-engineerus-quest-x-enginnerus.vercel.app',
  'engineerus-quest-x-enginnerus.vercel.app.evil.com', 'equest.kz.evil.com', 'api.equest.kz',
];

// ---------------- Task 1: preview isolation ----------------

test('vercel.json: production hosts keep exactly the production CSP (unchanged behaviour)', () => {
  for (const host of PRODUCTION) assert.deepEqual(cspsFor(host), [PRODUCTION_CSP_VALUE], host);
});

test('vercel.json: the main-branch alias and per-deployment URLs get the staging-only preview CSP', () => {
  for (const host of PREVIEWS) {
    assert.deepEqual(cspsFor(host), [PREVIEW_CSP_VALUE], host);
    const csp = cspsFor(host)[0];
    assert.equal(csp.includes(PRODUCTION_API_ORIGIN), false, `${host} cannot reach the production API`);
    assert.equal(csp.includes(PRODUCTION_SUPABASE_ORIGIN), false, `${host} cannot reach production Supabase`);
    assert.ok(csp.includes(PREVIEW_API_ORIGIN) && csp.includes(PREVIEW_SUPABASE_ORIGIN));
  }
  assert.equal(vercel.headers.some((rule) => rule.has?.some((c) => c.value === 'engineerus-quest-git-main-enginnerus.vercel.app')), false,
    'no exact production rule for the git-main alias remains');
});

test('vercel.json: lookalike and unrelated hosts match no host-scoped rule', () => {
  for (const host of UNRELATED) assert.deepEqual(cspsFor(host), [], host);
});

test('vercel.json host lists equal the frontend environment module, and origins equal the server CSP constants', () => {
  const exact = vercel.headers.flatMap((rule) => rule.has ?? []).map((c) => c.value).filter((v): v is string => typeof v === 'string');
  const patterns = vercel.headers.flatMap((rule) => rule.has ?? []).map((c) => c.value).filter((v): v is { re: string } => typeof v === 'object');
  assert.deepEqual([...exact].sort(), [...PRODUCTION_HOSTS].sort());
  assert.deepEqual(patterns.map((p) => p.re), [PREVIEW_HOST_PATTERN.source]);
  assert.deepEqual(PRODUCTION_SERVICES, { api: PRODUCTION_API_ORIGIN, supabase: PRODUCTION_SUPABASE_ORIGIN });
  assert.deepEqual(STAGING_SERVICES, { api: PREVIEW_API_ORIGIN, supabase: PREVIEW_SUPABASE_ORIGIN });
});

test('classifyHost recognises production, preview, local and other hosts', () => {
  for (const host of PRODUCTION) assert.equal(classifyHost(host), 'production', host);
  for (const host of PREVIEWS) assert.equal(classifyHost(host), 'preview', host);
  for (const host of ['localhost', '127.0.0.1', '[::1]', 'app.localhost']) assert.equal(classifyHost(host), 'local', host);
  for (const host of UNRELATED) assert.equal(classifyHost(host), 'other', host);
  assert.equal(classifyHost('EQUEST.KZ.'), 'production', 'case and trailing dot normalised');
});

test('serviceTarget compares origins only and treats empty and malformed values safely', () => {
  assert.equal(serviceTarget('https://api.equest.kz/', 'api'), 'production');
  assert.equal(serviceTarget(' https://avalndchkvkoqxsnrvxm.supabase.co ', 'supabase'), 'staging');
  assert.equal(serviceTarget('', 'api'), 'none');
  assert.equal(serviceTarget(undefined, 'supabase'), 'none');
  assert.equal(serviceTarget('not a url', 'api'), 'unknown');
  assert.equal(serviceTarget('https://api.equest.kz.evil.com', 'api'), 'unknown');
  assert.equal(serviceTarget('http://api.equest.kz', 'api'), 'unknown', 'scheme is part of the origin');
});

test('runtime guard: preview hosts refuse production services; production hosts refuse staging services', () => {
  const prod = { apiUrl: PRODUCTION_API_ORIGIN, supabaseUrl: PRODUCTION_SUPABASE_ORIGIN };
  const staging = { apiUrl: PREVIEW_API_ORIGIN, supabaseUrl: PREVIEW_SUPABASE_ORIGIN };
  assert.deepEqual(assessHostConfig('equest.kz', prod).problems, []);
  assert.deepEqual(assessHostConfig('engineerus-quest-git-main-enginnerus.vercel.app', staging).problems, []);
  // A production build reached through the main-branch alias or a deployment URL fails closed.
  for (const host of PREVIEWS) {
    const { problems } = assessHostConfig(host, prod);
    assert.deepEqual(problems.map((p) => [p.service, p.target]), [['api', 'production'], ['supabase', 'production']], host);
  }
  assert.equal(assessHostConfig('equest.kz', staging).problems.length, 2);
  assert.equal(assessHostConfig('equest.kz', { apiUrl: PRODUCTION_API_ORIGIN, supabaseUrl: PREVIEW_SUPABASE_ORIGIN }).problems.length, 1, 'mixed config refused');
  assert.equal(assessHostConfig('engineerus-quest-abc123-enginnerus.vercel.app', { apiUrl: 'https://elsewhere.example', supabaseUrl: '' }).problems[0].target, 'unknown');
  assert.deepEqual(assessHostConfig('equest.kz', { apiUrl: '', supabaseUrl: '' }).problems, [], 'unconfigured reaches neither environment');
  assert.deepEqual(assessHostConfig('localhost', prod).problems, [], 'local development is not restricted');
});

test('build guard: VERCEL_ENV decides which services a build may point at', () => {
  const prod = { apiUrl: PRODUCTION_API_ORIGIN, supabaseUrl: PRODUCTION_SUPABASE_ORIGIN };
  const staging = { apiUrl: PREVIEW_API_ORIGIN, supabaseUrl: PREVIEW_SUPABASE_ORIGIN };
  assert.deepEqual(assessBuildConfig('production', prod), []);
  assert.deepEqual(assessBuildConfig('preview', staging), []);
  assert.equal(assessBuildConfig('preview', prod).length, 2);
  assert.equal(assessBuildConfig('production', staging).length, 2);
  assert.deepEqual(assessBuildConfig(undefined, prod), []);
  assert.deepEqual(assessBuildConfig('development', staging), []);
});

test('Vite plugin fails a misconfigured Vercel build before output and never echoes key values', () => {
  const run = (env: Record<string, string | undefined>) => (deploymentGuardPlugin(env).configResolved as () => void)();
  assert.throws(() => run({ VERCEL_ENV: 'preview', VITE_API_URL: PRODUCTION_API_ORIGIN, VITE_SUPABASE_URL: PRODUCTION_SUPABASE_ORIGIN, VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_SHOULD_NOT_APPEAR' }),
    (error: Error) => /Deployment environment mismatch \(VERCEL_ENV=preview\)/.test(error.message) && !error.message.includes('SHOULD_NOT_APPEAR'));
  assert.throws(() => run({ VERCEL_ENV: 'production', VITE_API_URL: PREVIEW_API_ORIGIN }), /VITE_API_URL points to staging/);
  assert.doesNotThrow(() => run({ VERCEL_ENV: 'preview', VITE_API_URL: PREVIEW_API_ORIGIN, VITE_SUPABASE_URL: PREVIEW_SUPABASE_ORIGIN }));
  assert.doesNotThrow(() => run({}));
  assert.equal(deploymentGuardPlugin({}).apply, 'build');
});

test('runtime guard is wired before any Supabase client or API request, and renders a notice instead of the app', () => {
  const read = (file: string) => readFileSync(path.resolve(file), 'utf8');
  assert.match(read('src/lib/supabase.ts'), /isSupabaseConfigured = Boolean\(supabaseUrl && supabasePublishableKey\) && !deploymentConfigError/);
  assert.match(read('src/utils/api.ts'), /deploymentConfigError\s*\?\s*Promise\.reject\(new ApiError\(0, "deployment_misconfigured"/);
  const main = read('src/main.tsx');
  assert.ok(main.indexOf('if (deploymentConfigError)') < main.indexOf("import('./design/v12/app/v12Entry')"));
  assert.match(main, /renderDeploymentNotice\(root\)/);
  assert.match(read('src/config/deploymentGuard.ts'), /window\.location\.hostname/);
});

// ---------------- Task 2: version visibility ----------------

test('backend version: Render commit first, generic commit second, "unknown" fallback; only hex ids pass', () => {
  assert.deepEqual(resolveBuildVersion({ RENDER_GIT_COMMIT: '37C84F4AB12345678901234567890ABCDEF12345' }), { commit: '37c84f4ab123', source: 'render' });
  assert.deepEqual(resolveBuildVersion({ GIT_COMMIT_SHA: 'abcdef1' }), { commit: 'abcdef1', source: 'env' });
  assert.deepEqual(resolveBuildVersion({ RENDER_GIT_COMMIT: 'not-a-sha', GIT_COMMIT_SHA: 'abcdef1234' }), { commit: 'abcdef1234', source: 'env' });
  assert.deepEqual(resolveBuildVersion({}), { commit: 'unknown', source: 'unknown' });
  for (const unsafe of ['sk_live_abcdef1234', 'abc', 'abcdef1 ; rm', 'g'.repeat(40), 'a'.repeat(41), 'srv-da1b9qe1egvs73adf810']) {
    assert.equal(normalizeCommit(unsafe), null, unsafe);
  }
});

test('/api/health returns the version and no environment, service or credential values', async () => {
  const app = express();
  app.use(createHealthRouter({ commit: '37c84f4ab123', source: 'render' }));
  await withServer(app, async (base) => {
    for (const route of ['/health', '/api/health']) {
      const response = await fetch(`${base}${route}`);
      assert.equal(response.status, 200);
      const body = await response.json() as Record<string, unknown>;
      assert.deepEqual(Object.keys(body).sort(), ['service', 'status', 'timestamp', 'uptimeSeconds', 'version']);
      assert.deepEqual(body.version, { commit: '37c84f4ab123', source: 'render' });
      assert.doesNotMatch(JSON.stringify(body), /supabase|groq|secret|key|srv-|onrender|password|token/i);
    }
  });
  const fallback = express();
  fallback.use(createHealthRouter({ commit: 'unknown', source: 'unknown' }));
  await withServer(fallback, async (base) => {
    assert.deepEqual(((await (await fetch(`${base}/api/health`)).json()) as { version: unknown }).version, { commit: 'unknown', source: 'unknown' });
  });
});

test('frontend build metadata: validated commit and environment only, with fallbacks', () => {
  assert.deepEqual(resolveBuildMetadata({ VERCEL_GIT_COMMIT_SHA: '37c84f4ab1234567', VERCEL_ENV: 'preview' }), { commit: '37c84f4ab123', env: 'preview' });
  assert.deepEqual(resolveBuildMetadata({ GIT_COMMIT_SHA: 'ABCDEF1', VERCEL_ENV: 'production' }), { commit: 'abcdef1', env: 'production' });
  assert.deepEqual(resolveBuildMetadata({ VERCEL_GIT_COMMIT_SHA: '<script>', VERCEL_ENV: 'weird' }), { commit: 'unknown', env: 'local' });
  assert.deepEqual(resolveBuildMetadata({}), { commit: 'unknown', env: 'local' });
  const tag = buildMetaTag({ commit: '37c84f4ab123', env: 'preview' });
  assert.equal(tag, `<meta name="${BUILD_META_NAME}" content="commit=37c84f4ab123; env=preview" />`);
  const doc = { querySelector: () => ({ getAttribute: () => 'commit=37c84f4ab123; env=preview' }) } as unknown as Document;
  assert.deepEqual(readBuildMetadata(doc), { commit: '37c84f4ab123', env: 'preview' });
  assert.equal(readBuildMetadata({ querySelector: () => null } as unknown as Document), null);
  const html = (deploymentGuardPlugin({ VERCEL_GIT_COMMIT_SHA: '37c84f4ab1234567', VERCEL_ENV: 'preview' }).transformIndexHtml as (h: string) => string)('<head><title>x</title></head>');
  assert.match(html, /<meta name="engineerus-build" content="commit=37c84f4ab123; env=preview" \/>\n {2}<\/head>/);
  assert.doesNotMatch(html, /VITE_|supabase|key/i);
});

// ---------------- Task 3: own blocks ----------------

const USER = '96000000-0000-4000-8000-000000000001';
const PEER = '96000000-0000-4000-8000-000000000002';
const OTHER = '96000000-0000-4000-8000-000000000003';
const NOW = '2026-12-21T09:00:00.000Z';

function repository(overrides: Partial<DirectChatRepository> = {}): DirectChatRepository {
  return {
    listEligibleContacts: async () => [], getOrCreate: async () => ({ conversation_id: 'c' }), list: async () => ({ conversations: [], next_cursor: null }),
    listMessages: async () => ({ messages: [], next_cursor: null }), send: async () => { throw new Error('unused'); },
    markRead: async () => ({ read_at: NOW }), block: async () => {}, unblock: async () => {}, listBlocks: async () => [], ...overrides,
  };
}
function appFor(repo: DirectChatRepository, userId = USER) {
  const app = express(); app.use(express.json());
  const auth: RequestHandler = (_q, r, n) => { r.locals.auth = { userId, accessToken: `token-${userId}`, claims: {} }; n(); };
  const pass: RequestHandler = (_q, _r, n) => n();
  app.use(createDirectChatsRouter(auth, pass, pass, pass, repo)); return app;
}

test('GET /api/direct-chat/blocks returns only the caller\'s own blocks, using the verified identity', async () => {
  const calls: Array<{ token: string; userId: string }> = [];
  const repo = repository({ listBlocks: async (token, userId) => { calls.push({ token, userId }); return [{ profile_id: PEER, created_at: NOW }]; } });
  await withServer(appFor(repo), async (base) => {
    const response = await fetch(`${base}/api/direct-chat/blocks`);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    assert.deepEqual(await response.json(), { blocks: [{ profile_id: PEER, created_at: NOW }] });
  });
  assert.deepEqual(calls, [{ token: `token-${USER}`, userId: USER }]);
});

test('the block list cannot be redirected to another user: parameters are refused', async () => {
  let called = false;
  const repo = repository({ listBlocks: async () => { called = true; return []; } });
  await withServer(appFor(repo), async (base) => {
    for (const query of [`?user_id=${OTHER}`, `?blocker_id=${OTHER}`, '?limit=1000']) {
      const response = await fetch(`${base}/api/direct-chat/blocks${query}`);
      assert.equal(response.status, 400, query);
      assert.equal(((await response.json()) as { error: { code: string } }).error.code, 'invalid_block_query');
    }
  });
  assert.equal(called, false);
});

test('empty block list and repository errors are returned safely', async () => {
  await withServer(appFor(repository()), async (base) => {
    assert.deepEqual(await (await fetch(`${base}/api/direct-chat/blocks`)).json(), { blocks: [] });
  });
  const failing = repository({ listBlocks: async () => { throw new PersistenceError(503, 'persistence_unavailable', 'Unavailable.'); } });
  await withServer(appFor(failing), async (base) => {
    const response = await fetch(`${base}/api/direct-chat/blocks`);
    assert.equal(response.status, 503);
    assert.doesNotMatch(await response.text(), /token-|stack|supabase/i);
  });
});

test('row filter keeps only well-formed rows made by the caller (defence in depth on top of RLS)', () => {
  const rows = [
    { blocker_id: USER, blocked_id: PEER, created_at: NOW },
    { blocker_id: OTHER, blocked_id: USER, created_at: NOW }, // someone else's block of the caller: never listed
    { blocker_id: OTHER, blocked_id: PEER, created_at: NOW },
    { blocker_id: USER, blocked_id: 'not-a-uuid', created_at: NOW },
    { blocker_id: USER, blocked_id: OTHER },
    null,
  ];
  assert.deepEqual(ownBlocksFromRows(rows, USER), [{ profile_id: PEER, created_at: NOW }]);
  assert.deepEqual(ownBlocksFromRows(null, USER), []);
  assert.deepEqual(ownBlocksFromRows({ length: 1 }, USER), []);
  const many = Array.from({ length: MAX_LISTED_BLOCKS + 5 }, (_, i) => ({ blocker_id: USER, blocked_id: `96000000-0000-4000-8000-${String(i).padStart(12, '0')}`, created_at: NOW }));
  assert.equal(ownBlocksFromRows(many, USER).length, MAX_LISTED_BLOCKS);
});

test('repository reads user_blocks with the caller token, an explicit blocker filter and a bound; the database policy is owner-only', () => {
  const source = readFileSync(path.resolve('server/persistence/directChats.ts'), 'utf8');
  const body = source.slice(source.indexOf('async listBlocks('), source.indexOf('return ownBlocksFromRows(data, userId);'));
  assert.match(body, /createSupabaseUserClient\(env, accessToken\)/);
  assert.doesNotMatch(body, /admin\./, 'never the service-role client');
  assert.match(body, /\.from\("user_blocks"\)/);
  assert.match(body, /\.eq\("blocker_id", userId\)/);
  assert.match(body, /\.limit\(MAX_LISTED_BLOCKS\)/);
  const migration = readFileSync(path.resolve('supabase/migrations/20260824084316_direct_chat_foundation.sql'), 'utf8').replace(/\r\n/g, '\n');
  assert.match(migration, /create policy user_blocks_owner_select\non public\.user_blocks for select to authenticated\nusing \(\(select auth\.uid\(\)\) = blocker_id\);/);
  assert.match(migration, /grant select \(blocker_id, blocked_id, created_at\) on public\.user_blocks to authenticated;/);
});

test('client helper calls only the read-only list endpoint', async () => {
  const calls: Array<{ endpoint: string; method?: string }> = [];
  const fetcher: DirectChatFetcher = async <T>(endpoint: string, options?: RequestInit) => { calls.push({ endpoint, method: options?.method }); return { blocks: [] } as T; };
  assert.deepEqual(await listDirectChatBlocks(fetcher), { blocks: [] });
  assert.deepEqual(calls, [{ endpoint: '/api/direct-chat/blocks', method: undefined }]);
});

// UI behaviour (restore after reload, sync, race, errors) is in fixtures/phase4-1-blocks.cases.tsx.
import './fixtures/phase4-1-blocks.cases';
