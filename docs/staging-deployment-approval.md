# Staging deployment approval checklist (V12, Phase 4.2A)

Non-secret. Values marked **[verify]** come from code and host names. They have not been confirmed
in a dashboard. Full settings are in `docs/staging-configuration-checklist.md`.

## What gets deployed

| Item | Value |
|---|---|
| Git branch | `integration/v12-phase4-1` (not merged into `main` or `staging/*`) |
| Git commit | The Phase 4.2A commit on that branch (see the report). Code under test is `cb3081a` plus the local integration test only |
| Vercel | Team `enginnerus`, project `engineerus-quest` **[verify]**. **Preview** scope only. Production scope untouched |
| Preview URL to test | `https://engineerus-quest-git-integration-v12-phase4-1-enginnerus.vercel.app` (branch alias). Do **not** use per-deployment URLs (CORS refuses them) or the `git-main` alias (it shows the environment notice) |
| Render | Staging service `srv-da1b9qe1egvs73adf810` at `https://engineerus-quest-supabase.onrender.com` (the ID is pinned in `server/ai/stagingUsageLimits.ts`). Production service untouched |
| Supabase | Staging project `avalndchkvkoqxsnrvxm`. Production `gsudtcyoaknehfixaxha` untouched |
| Migrations | None in this release (all 33 already exist; verify staging has all 33) |

## Settings (names only; values entered by the owner)

| Where | Settings |
|---|---|
| Vercel **Preview** | `VITE_API_URL` = staging API, `VITE_SUPABASE_URL` = staging Supabase, `VITE_SUPABASE_PUBLISHABLE_KEY` (staging publishable), `VITE_UI_MODE` = `optin` |
| Vercel Production | **No change.** Before any later production deploy, confirm `VITE_API_URL` is `https://api.equest.kz` or empty, and `VITE_SUPABASE_URL` is the production URL (the build guard enforces this) |
| Render staging | `NODE_ENV`, `FRONTEND_ORIGIN` (exact preview alias), `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `SUPABASE_JWT_AUDIENCE`, `GROQ_API_KEY` (staging key recommended), `GROQ_MODEL`, `KAZSTANDARD_LOOKUP_ENABLED`, `STAGING_AI_USAGE_LIMITS=true`, `GROQ_USAGE_DIAGNOSTICS=true`. `RENDER_GIT_COMMIT` is automatic |
| Supabase staging Auth | Sign-ups ON, Email ON, Google ON (staging OAuth client), anonymous OFF, Site URL and Redirect URLs = preview alias |
| Google OAuth | Redirect URI `https://avalndchkvkoqxsnrvxm.supabase.co/auth/v1/callback`; QA accounts as test users |

## Order

1. Owner verifies the staging Supabase project: 33 migrations, Advisor clean, Auth settings, redirect URLs.
2. Owner approves the **push** of `integration/v12-phase4-1`.
3. Set or confirm the Render staging variables. Deploy Render staging from the pushed commit.
4. Check the API: `GET /api/health` → `version.commit` equals the commit. `GET /api/leaderboard` → `"demo": true`.
5. Set or confirm the Vercel Preview variables. The push creates the preview; a misconfigured preview fails at build.
6. Check the frontend: the meta tag `engineerus-build` shows the same commit and `env=preview`; the CSP header lists staging origins only.
7. Run the smoke tests below, then the full QA matrix (`build/v12-validation/phase4/STAGING-QA-PLAN.md` §5).

## Rollback (staging)

| Problem | Action |
|---|---|
| V12 issue | `?ui=legacy` per user, or Preview `VITE_UI_MODE=legacy` and redeploy |
| Frontend issue | Redeploy the previous preview |
| Backend issue | Render "Rollback" to the previous staging deploy (API routes are additive; the old frontend keeps working) |
| AI cost or limit issue | Unset `STAGING_AI_USAGE_LIMITS` or stop the staging service |
| Data | No schema change. Staging test data can be removed by the owner. Production is never touched |

## Smoke tests right after deployment (test accounts only)

- [ ] Health: commit matches; `source` = `render`.
- [ ] Preview page meta: commit matches; `env=preview`.
- [ ] Network tab: requests go only to the preview origin, the staging API and staging Supabase.
- [ ] `git-main` alias shows the environment notice and makes no production requests; `equest.kz` unchanged.
- [ ] Email sign-up of a new test account; confirmation; profile and XP initialised.
- [ ] Google sign-in returns to the preview alias.
- [ ] Messages: A blocks B → reload → still blocked; unblock → reload → not blocked; B cannot see A's block.
- [ ] Tutor answers once (rate limit and size limit messages appear when exceeded).
- [ ] CORS: a request from another origin is refused.
