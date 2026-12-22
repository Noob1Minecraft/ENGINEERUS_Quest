# Staging configuration verification checklist (non-secret)

Use this before every staging QA run. It lists **names and expected public values only**. Never paste
secret values (Supabase secret key, Groq keys, OAuth client secret) into tickets, chats or this file.
Public registration (email/password and Google) must stay enabled in both environments.

| Environment | Frontend hosts | API | Supabase |
|---|---|---|---|
| Production | `equest.kz`, `www.equest.kz`, `engineerus-quest.vercel.app`, `engineerus-quest-enginnerus.vercel.app` | `https://api.equest.kz` | `https://gsudtcyoaknehfixaxha.supabase.co` |
| Staging (preview) | `engineerus-quest-<anything>-enginnerus.vercel.app`: branch aliases (including `git-main`) and per-deployment URLs | `https://engineerus-quest-supabase.onrender.com` (Render `srv-da1b9qe1egvs73adf810`) | `https://avalndchkvkoqxsnrvxm.supabase.co` |

The single source of truth in code is `src/config/deploymentEnvironment.ts`. Tests keep it equal to
`vercel.json` and `server/security/contentSecurityPolicy.ts`.

## How environments are kept apart (three independent layers)

1. **Build guard** (`vite.config.ts`). Vercel sets `VERCEL_ENV` for every build:
   - a `preview` build fails if `VITE_API_URL` or `VITE_SUPABASE_URL` point at production;
   - a `production` build fails if they point at staging;
   - an empty value is allowed, because it reaches neither environment.
2. **Runtime guard** (`src/config/deploymentGuard.ts`). In the browser, a preview host with production services, or a production host with staging services, gets:
   - no Supabase client;
   - no API requests;
   - a RU/KK/EN notice instead of the app.
   This covers a production build opened through `engineerus-quest-git-main-…` or a deployment URL.
3. **CSP** (`vercel.json`):
   - production hosts may connect only to production services;
   - every other project URL may connect only to staging services;
   - lookalike hosts get no host rule.

## 1. Vercel (team `enginnerus`, project Engineerus Quest)

- [ ] **Production branch** is `main`. Production custom domains are exactly the four production hosts above. If any other production domain exists, add it to `PRODUCTION_HOSTS` and `vercel.json` before deploying this change.
- [ ] **Production** scope variables:
  - `VITE_API_URL` = `https://api.equest.kz` (or empty);
  - `VITE_SUPABASE_URL` = production URL;
  - `VITE_SUPABASE_PUBLISHABLE_KEY` = production *publishable* key;
  - `VITE_UI_MODE` unset (legacy).
  - Verify these **before merging**: the build guard will refuse a production build with staging values.
- [ ] **Preview** scope variables (all preview branches):
  - `VITE_API_URL` = `https://engineerus-quest-supabase.onrender.com`;
  - `VITE_SUPABASE_URL` = `https://avalndchkvkoqxsnrvxm.supabase.co`;
  - `VITE_SUPABASE_PUBLISHABLE_KEY` = staging *publishable* key;
  - `VITE_UI_MODE` = `optin`.
- [ ] No branch-specific Preview override points at production.
- [ ] "Automatically expose System Environment Variables" is on, so `VERCEL_ENV` and `VERCEL_GIT_COMMIT_SHA` reach the build.
- [ ] Deployment Protection for previews: decide who may open previews (QA testers need access).
- [ ] After a preview deploy, the page source contains `<meta name="engineerus-build" content="commit=<sha12>; env=preview">`.
- [ ] After a preview deploy, the `Content-Security-Policy` response header contains the staging origins and no production origins.

## 2. Render staging service (`srv-da1b9qe1egvs73adf810`)

- [ ] Deploys the same commit as the Vercel preview (compare `GET /api/health` → `version.commit` with the frontend meta tag).
- [ ] Build `npm ci && npm run build`; start `npm start`; Node 24.18.0.
- [ ] `NODE_ENV` = `production`.
- [ ] `FRONTEND_ORIGIN` = exact preview alias origin(s), comma-separated, **no production origins and no wildcards**.
- [ ] `SUPABASE_URL` = staging URL; `SUPABASE_PUBLISHABLE_KEY` and `SUPABASE_SECRET_KEY` = staging keys (all three set together or the server will not start).
- [ ] `SUPABASE_JWT_AUDIENCE` = `authenticated`.
- [ ] `GROQ_API_KEY` (and optional `GROQ_API_KEY_2`): a separate staging key is recommended. `GROQ_MODEL` as in production.
- [ ] `STAGING_AI_USAGE_LIMITS` = `true`; `GROQ_USAGE_DIAGNOSTICS` = `true` while measuring.
- [ ] `KAZSTANDARD_LOOKUP_ENABLED` as in production.
- [ ] `RENDER_GIT_COMMIT` is provided automatically by Render for Git deploys. For a manual image deploy, set `GIT_COMMIT_SHA` instead, otherwise health shows `"commit": "unknown"`.
- [ ] `GET /api/health` → 200 with `{"version":{"commit":"<sha12>","source":"render"}}`.
- [ ] `GET /api/leaderboard` includes `"demo": true` (proves the new code is live).
- [ ] CORS preflight from the preview origin is allowed; from `https://example.com` it is not.

## 3. Staging Supabase (`avalndchkvkoqxsnrvxm`)

- [ ] **Migrations:** the applied list equals the 33 files in `supabase/migrations` (latest `20260928140630_resolve_signup_username_collisions`). Phase 4.1 adds **no** migration.
- [ ] **RLS:**
  - Security Advisor shows no "RLS disabled" or "policy missing" findings;
  - `user_blocks` has policy `user_blocks_owner_select` (`auth.uid() = blocker_id`) and only the column grant `select (blocker_id, blocked_id, created_at)` for `authenticated`;
  - storage buckets are private.
- [ ] **Auth → Providers:**
  - "Allow new users to sign up" **ON**;
  - Email ON;
  - "Confirm email" as in production;
  - Anonymous sign-ins **OFF**;
  - Google ON with the staging OAuth client (credentials entered only in the dashboard).
- [ ] **Auth → URL configuration:**
  - Site URL = the main preview alias origin;
  - Redirect URLs list each preview alias origin used for QA (exact origins; avoid broad wildcards);
  - no production origins.
- [ ] **Auth → SMTP and rate limits:** custom SMTP, or accept the default mailer's low hourly limit for sign-up tests. Record the rate limits.
- [ ] **Test accounts** only (owner-controlled addresses). One staging-only admin.

## 4. Google OAuth (staging client)

- [ ] Authorised redirect URI: `https://avalndchkvkoqxsnrvxm.supabase.co/auth/v1/callback`.
- [ ] The production client is unchanged. The staging callback is not added to the production client unless you choose to share one client.
- [ ] If the consent screen is in "Testing", every Google QA account is listed as a test user.
- [ ] After Google sign-in, the browser returns to the same preview origin it started from (`redirectTo: window.location.origin`).

## 5. Production/staging separation (spot checks after each staging deploy)

- [ ] DevTools → Network on the preview: requests go only to the preview origin, `engineerus-quest-supabase.onrender.com` and `avalndchkvkoqxsnrvxm.supabase.co`.
- [ ] Opening `engineerus-quest-git-main-enginnerus.vercel.app` shows the "configured for a different environment" notice, and makes no request to `api.equest.kz` or the production Supabase.
- [ ] `equest.kz` loads normally; its CSP is unchanged; its meta tag shows `env=production`.
- [ ] A staging test account cannot sign in on `equest.kz` (separate Auth projects).
- [ ] No production user appears in staging leaderboards, projects or contacts.
