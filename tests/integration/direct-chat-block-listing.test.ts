// Phase 4.2A: GET /api/direct-chat/blocks end to end against the LOCAL loopback Supabase stack only.
// Real local Auth (password sign-in), real JWT verification (JWKS), real repository, PostgREST and RLS.
// Synthetic @example.test users are created and deleted by this test.
import assert from 'node:assert/strict';
import test from 'node:test';
import express from 'express';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { loadServerEnv } from '../../server/config/env';
import { createSupabaseAccessTokenVerifier } from '../../server/auth/supabaseJwt';
import { createRequireAuth } from '../../server/middleware/requireAuth';
import { createDirectChatRepository } from '../../server/persistence/directChats';
import { createDirectChatsRouter } from '../../server/routes/directChats';
import { withServer } from '../helpers';

const url = process.env.TEST_SUPABASE_URL;
const publishableKey = process.env.TEST_SUPABASE_PUBLISHABLE_KEY;
const secretKey = process.env.TEST_SUPABASE_SECRET_KEY;
if (!url || !publishableKey || !secretKey || !/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(url)) {
  throw new Error('Block listing integration tests require the local loopback Supabase stack.');
}

type Identity = { id: string; token: string; client: SupabaseClient };
async function identity(admin: SupabaseClient, label: string): Promise<Identity> {
  const email = `phase-4-2a-${label}-${crypto.randomUUID()}@example.test`;
  const password = `Local-${crypto.randomUUID()}-9a!`;
  const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (created.error || !created.data.user) throw created.error ?? new Error('Local user creation failed.');
  const client = createClient(url!, publishableKey!, { auth: { persistSession: false } });
  const signedIn = await client.auth.signInWithPassword({ email, password });
  if (signedIn.error || !signedIn.data.session) throw signedIn.error ?? new Error('Local sign-in failed.');
  return { id: created.data.user.id, token: signedIn.data.session.access_token, client };
}

test('own blocks only, synchronised with block/unblock, verified tokens required', async () => {
  const admin = createClient(url, secretKey, { auth: { persistSession: false } });
  const env = loadServerEnv({ NODE_ENV: 'test', SUPABASE_URL: url, SUPABASE_PUBLISHABLE_KEY: publishableKey, SUPABASE_SECRET_KEY: secretKey });
  const pass: express.RequestHandler = (_q, _r, n) => n();
  const app = express(); app.use(express.json());
  app.use(createDirectChatsRouter(createRequireAuth(createSupabaseAccessTokenVerifier(env)), pass, pass, pass, createDirectChatRepository(env)));
  const users: Identity[] = [];
  try {
    const [a, b, c] = [await identity(admin, 'a'), await identity(admin, 'b'), await identity(admin, 'c')];
    users.push(a, b, c);
    await withServer(app, async (base) => {
      const call = (who: Identity | null, method = 'GET', path = '/api/direct-chat/blocks') =>
        fetch(`${base}${path}`, { method, headers: who ? { Authorization: `Bearer ${who.token}` } : {} });
      const list = async (who: Identity) => {
        const response = await call(who); assert.equal(response.status, 200);
        return ((await response.json()) as { blocks: Array<{ profile_id: string }> }).blocks.map((x) => x.profile_id).sort();
      };

      assert.equal((await call(null)).status, 401, 'no token');
      const forged = await fetch(`${base}/api/direct-chat/blocks`, { headers: { Authorization: `Bearer ${a.token.slice(0, -4)}AAAA` } });
      assert.equal(forged.status, 401, 'tampered token');
      assert.deepEqual(await list(a), [], 'empty list');

      // A blocks B; C blocks A and B.
      assert.equal((await call(a, 'POST', `/api/direct-chat/blocks/${b.id}`)).status, 204);
      assert.equal((await call(c, 'POST', `/api/direct-chat/blocks/${a.id}`)).status, 204);
      assert.equal((await call(c, 'POST', `/api/direct-chat/blocks/${b.id}`)).status, 204);
      assert.equal((await call(a, 'POST', `/api/direct-chat/blocks/${b.id}`)).status, 204, 'idempotent');

      assert.deepEqual(await list(a), [b.id], 'A sees only the block A made (not C blocking A)');
      assert.deepEqual(await list(b), [], 'B, blocked by two people, sees nothing');
      assert.deepEqual(await list(c), [a.id, b.id].sort());
      assert.equal((await call(a, 'GET', `/api/direct-chat/blocks?blocker_id=${c.id}`)).status, 400, 'cannot ask for another user');

      // Direct PostgREST access with A's own token is limited by RLS too.
      const direct = await a.client.from('user_blocks').select('blocker_id, blocked_id');
      assert.equal(direct.error, null);
      assert.deepEqual(direct.data, [{ blocker_id: a.id, blocked_id: b.id }]);
      const insert = await a.client.from('user_blocks').insert({ blocker_id: c.id, blocked_id: b.id });
      assert.ok(insert.error, 'direct insert refused');

      // Unblock keeps the list in sync ("reload" = a fresh GET).
      assert.equal((await call(a, 'DELETE', `/api/direct-chat/blocks/${b.id}`)).status, 204);
      assert.deepEqual(await list(a), []);
      assert.deepEqual(await list(c), [a.id, b.id].sort(), 'other users unaffected');
    });
  } finally {
    for (const user of users) { const result = await admin.auth.admin.deleteUser(user.id); if (result.error) throw result.error; }
  }
});
