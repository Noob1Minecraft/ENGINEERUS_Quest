// Owner decision (2026-12-19): Engineerus Quest intentionally allows PUBLIC registration through
// Supabase Auth, with email/password and Google OAuth. These tests fail if registration is hidden,
// gated by invitations or admission lists, or if new accounts stop being initialised.
// Local mocks only: no Supabase project and no network.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import express, { type RequestHandler } from 'express';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SignJWT, createLocalJWKSet, exportJWK, generateKeyPair } from 'jose';
import { AuthProvider, continueWithGoogle, registerWithEmail, type RegistrationClient } from '../src/auth/AuthContext';
import { AuthModal } from '../src/components/AuthModal';
import { TRANSLATIONS } from '../src/data';
import type { Language } from '../src/types';
import { loadServerEnv } from '../server/config/env';
import { AnonymousAccessTokenError, createSupabaseAccessTokenVerifier } from '../server/auth/supabaseJwt';
import { createRequireAuth } from '../server/middleware/requireAuth';
import { createBetaRouter } from '../server/routes/beta';
import { createMeRouter, type CanonicalUser } from '../server/routes/me';
import type { BetaParticipant, BetaRepository } from '../server/persistence/beta';
import { withServer } from './helpers';

const NEW_USER = 'ee000000-0000-4000-8000-0000000000a1';
const EXISTING_USER = 'ee000000-0000-4000-8000-0000000000b2';
const ISSUER = 'https://example.supabase.co/auth/v1';
const env = loadServerEnv({
  NODE_ENV: 'test',
  SUPABASE_URL: 'https://example.supabase.co',
  SUPABASE_PUBLISHABLE_KEY: 'test-publishable-placeholder',
  SUPABASE_SECRET_KEY: 'test-secret-placeholder',
});

function fakeClient(result: { session?: unknown; error?: Error } = {}) {
  const calls: { signUp: unknown[]; oauth: unknown[] } = { signUp: [], oauth: [] };
  const client: RegistrationClient = {
    auth: {
      signUp: async (credentials) => { calls.signUp.push(credentials); return { data: { session: (result.session ?? null) as never }, error: result.error ?? null }; },
      signInWithOAuth: async (credentials) => { calls.oauth.push(credentials); return { error: result.error ?? null }; },
    },
  };
  return { client, calls };
}

async function signer() {
  const { publicKey, privateKey } = await generateKeyPair('ES256');
  const jwk = await exportJWK(publicKey);
  const keySet = createLocalJWKSet({ keys: [{ ...jwk, kid: 'reg-key', alg: 'ES256' }] });
  const sign = (subject: string, extra: Record<string, unknown> = {}) => new SignJWT({ role: 'authenticated', ...extra })
    .setProtectedHeader({ alg: 'ES256', kid: 'reg-key' })
    .setSubject(subject).setIssuer(ISSUER).setAudience('authenticated').setIssuedAt().setExpirationTime('5m')
    .sign(privateKey);
  return { keySet, sign };
}

const renderAuth = (lang: Language) => renderToStaticMarkup(
  React.createElement(AuthProvider, null, React.createElement(AuthModal, { lang, isOpen: true, onClose: () => undefined })),
);

test('email registration calls Supabase signUp with the username for profile initialisation', async () => {
  const { client, calls } = fakeClient();
  const result = await registerWithEmail(client, '  new.student@example.test ', 'correct horse battery', '  new_student ');
  assert.deepEqual(calls.signUp, [{
    email: 'new.student@example.test',
    password: 'correct horse battery',
    options: { data: { username: 'new_student', display_name: 'new_student' } },
  }]);
  assert.deepEqual(result, { requiresEmailConfirmation: true }, 'confirmation-required projects return no session');
  const confirmed = fakeClient({ session: { access_token: 'local-placeholder' } });
  assert.deepEqual(await registerWithEmail(confirmed.client, 'a@example.test', 'pw-123456', 'a'), { requiresEmailConfirmation: false });
  const failing = fakeClient({ error: new Error('User already registered') });
  await assert.rejects(registerWithEmail(failing.client, 'a@example.test', 'pw-123456', 'a'), /already registered/);
});

test('Google registration starts the Supabase OAuth flow back to the site', async () => {
  const { client, calls } = fakeClient();
  await continueWithGoogle(client, 'https://equest.kz');
  assert.deepEqual(calls.oauth, [{ provider: 'google', options: { redirectTo: 'https://equest.kz' } }]);
  const source = readFileSync(path.resolve('src/auth/AuthContext.tsx'), 'utf8');
  assert.match(source, /continueWithGoogle\(requireSupabase\(\), window\.location\.origin\)/);
  assert.match(source, /registerWithEmail\(requireSupabase\(\), email, password, username\)/);
});

for (const lang of ['ru', 'kk', 'en'] as const) {
  test(`the sign-in dialog offers public registration and Google (${lang})`, () => {
    const t = TRANSLATIONS[lang];
    const html = renderAuth(lang);
    assert.match(html, /class="eq-auth-tabs"/, 'login/registration tabs are shown');
    assert.ok(html.includes(`>${t.registerBtn}<`), 'registration tab is visible');
    assert.match(html, /Google/, 'Google sign-in is visible');
    assert.doesNotMatch(html, /invit|приглаш|шақыру/i, 'no invitation-only wording');
  });
}

test('the dialog submits registrations directly, with no invitation or mode condition', () => {
  const source = readFileSync(path.resolve('src/components/AuthModal.tsx'), 'utf8');
  assert.match(source, /if \(isRegister\) \{\s*const result = await auth\.signUp\(email, password, username\)/);
  assert.match(source, /await auth\.signInWithGoogle\(\)/);
  assert.doesNotMatch(source, /registrationMode|REGISTRATION_MODE|registrationOpen|inviteOnly/);
});

test('newly created accounts are initialised by database triggers (profile, progress, settings, beta)', () => {
  const dir = path.resolve('supabase/migrations');
  const sql = readdirSync(dir).sort().map((file) => readFileSync(path.join(dir, file), 'utf8')).join('\n');
  assert.match(sql, /create trigger on_auth_user_created_profile\s+after insert on auth\.users/);
  assert.match(sql, /create trigger on_profile_created_progress\s+after insert on public\.profiles/);
  assert.match(sql, /create trigger on_profile_created_private_settings\s+after insert on public\.profiles/);
  assert.match(sql, /create trigger on_profile_created_beta_participant\s+after insert on public\.profiles/);
  for (const name of ['on_auth_user_created_profile', 'on_profile_created_progress', 'on_profile_created_private_settings', 'on_profile_created_beta_participant']) {
    assert.doesNotMatch(sql, new RegExp(`drop trigger[^;]*${name}`), `${name} is never dropped`);
  }
  assert.doesNotMatch(sql, /beta_admissions|invited_at is not null/, 'no admission or invitation gate in the schema');
  const latest = readFileSync(path.join(dir, '20260928140630_resolve_signup_username_collisions.sql'), 'utf8');
  assert.match(latest, /create or replace function public\.handle_new_auth_user\(\)/, 'username collisions are resolved at sign-up');
});

function appFor(verifyKey: Awaited<ReturnType<typeof signer>>['keySet'], calls: string[]) {
  const authenticate = createRequireAuth(createSupabaseAccessTokenVerifier(env, verifyKey));
  const passThrough: RequestHandler = (_request, _response, next) => next();
  const participant: BetaParticipant = {
    status: 'active', cohort: 'controlled-beta-2026', source: null, onboarding_started_at: null, onboarding_completed_at: null,
    created_at: '2026-12-19T00:00:00.000Z', updated_at: '2026-12-19T00:00:00.000Z',
  };
  const beta: BetaRepository = {
    ensureParticipant: async (userId) => { calls.push(`ensure:${userId}`); return participant; },
    startOnboarding: async () => participant, completeOnboarding: async () => participant,
    submitFeedback: async () => ({ id: 'fb000000-0000-4000-8000-000000000001', created_at: participant.created_at }),
    recordEvent: async () => undefined,
  };
  const loadCanonicalUser = async (userId: string) => {
    calls.push(`me:${userId}`);
    return {
      profile: { id: userId, username: 'new_student', display_name: 'new_student' },
      private_settings: { preferred_lang: 'ru' },
      progress: { total_xp: 0, level: 1, streak_days: 0 },
      completed_quests: [],
    } as unknown as CanonicalUser;
  };
  const app = express();
  app.use(express.json());
  app.use(createMeRouter(authenticate, passThrough, loadCanonicalUser, async () => ({ recorded: true } as never), async () => undefined));
  app.use(createBetaRouter(authenticate, passThrough, beta));
  return app;
}

test('a newly registered user and an existing user both reach their profile and beta state', async () => {
  const { keySet, sign } = await signer();
  const calls: string[] = [];
  await withServer(appFor(keySet, calls), async (base) => {
    for (const [userId, claims] of [
      [NEW_USER, { app_metadata: { provider: 'email', providers: ['email'] } }],
      [NEW_USER, { app_metadata: { provider: 'google', providers: ['google'] } }],
      [EXISTING_USER, {}],
    ] as const) {
      const headers = { authorization: `Bearer ${await sign(userId, claims)}` };
      const me = await fetch(`${base}/api/me`, { headers });
      assert.equal(me.status, 200, `profile for ${userId}`);
      assert.equal((await me.json()).profile.id, userId);
      const state = await fetch(`${base}/api/beta/state`, { headers });
      assert.equal(state.status, 200, `beta state for ${userId}`);
      assert.ok((await state.json()).participant, 'participant returned without any admission step');
    }
  });
  assert.ok(calls.includes(`ensure:${NEW_USER}`), 'a brand-new account is enrolled on first use');
  assert.ok(calls.includes(`me:${EXISTING_USER}`));
});

test('only anonymous (non-registered) sessions are refused; registered accounts are not', async () => {
  const { keySet, sign } = await signer();
  const verify = createSupabaseAccessTokenVerifier(env, keySet);
  await assert.rejects(verify(await sign(NEW_USER, { is_anonymous: true })), AnonymousAccessTokenError);
  assert.equal((await verify(await sign(NEW_USER, { is_anonymous: false }))).userId, NEW_USER);
  assert.equal((await verify(await sign(NEW_USER))).userId, NEW_USER, 'tokens without the claim are accepted');
  await withServer(appFor(keySet, []), async (base) => {
    const response = await fetch(`${base}/api/me`, { headers: { authorization: `Bearer ${await sign(NEW_USER, { is_anonymous: true })}` } });
    assert.equal(response.status, 403);
    assert.equal((await response.json()).error.code, 'anonymous_not_allowed');
  });
});

test('no invitation, admission or allowlist gate exists anywhere in the application', () => {
  const files: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir)) {
      const full = path.join(dir, entry);
      if (statSync(full).isDirectory()) walk(full);
      else if (/\.(ts|tsx)$/.test(entry)) files.push(full);
    }
  };
  for (const dir of ['src', 'server']) walk(path.resolve(dir));
  files.push(path.resolve('server.ts'));
  const source = files.map((file) => readFileSync(file, 'utf8')).join('\n');
  for (const pattern of [/beta_admission/i, /BETA_ADMISSION/, /REGISTRATION_MODE/, /registrationPolicy/, /invite[-_ ]?only/i]) {
    assert.doesNotMatch(source, pattern, String(pattern));
  }
  const example = readFileSync(path.resolve('.env.example'), 'utf8');
  assert.doesNotMatch(example, /REGISTRATION_MODE|BETA_ADMISSION/);
});
