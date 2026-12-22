# Staging deployment approval checklist (V12, Phase 4.2B)

Non-secret. Status values:
- **VERIFIED**: read-only public probe on 2026-12-21, or the repository code.
- **UNVERIFIED**: needs dashboard access I do not have (Vercel team `enginnerus`, Render, the staging Supabase organisation, Google Cloud). The Supabase connector here sees only one unrelated project.

Full settings are in `docs/staging-configuration-checklist.md`.

## What gets deployed

| Item | Value | Status |
|---|---|---|
| Git branch | `integration/v12-phase4-1` (local only; not on GitHub; not merged) | VERIFIED |
| Git commit | The Phase 4.2B commit (see the report). Application code is unchanged since `cb3081a`; 4.2A/4.2B add tests and docs only | VERIFIED |
| Production | `main` = `e08d827` on GitHub; untouched | VERIFIED |
| Vercel | Team `enginnerus`, project `engineerus-quest`, **Preview** scope only | Project name and settings UNVERIFIED |
| Preview URL | `https://engineerus-quest-git-integration-v12-phase4-1-enginnerus.vercel.app` (branch alias). Not per-deployment URLs (CORS refuses them); not the `git-main` alias (environment notice) | Pattern VERIFIED in code |
| Preview access | Vercel previews return **302 to Vercel sign-in** (Deployment Protection on). QA testers need Vercel team access or a protection bypass decided by the owner | VERIFIED (probe) |
| Render | Staging service `srv-da1b9qe1egvs73adf810`, `https://engineerus-quest-supabase.onrender.com`. Health OK; its leaderboard returns `"demo": true`; its health has no `version` field, so it does **not** yet run this branch | Probe VERIFIED; settings UNVERIFIED |
| Render sharing | The same staging API currently serves the `staging/tutor-guided-pipeline` preview: its CORS allows only `…git-staging-tutor-guided-pipeline-enginnerus.vercel.app`. Deploying this branch replaces that backend | VERIFIED (probe); **owner decision** |
| Supabase | Staging project `avalndchkvkoqxsnrvxm`; production `gsudtcyoaknehfixaxha` untouched | Settings UNVERIFIED |
| Migrations | None added. The repository has 33; R3 `20261219100000_beta_admission_gate.sql` is **not** included | VERIFIED |

## Settings (names only; the owner enters values)

| Where | Settings | Status |
|---|---|---|
| Vercel **Preview** | `VITE_API_URL` = `https://engineerus-quest-supabase.onrender.com`, `VITE_SUPABASE_URL` = `https://avalndchkvkoqxsnrvxm.supabase.co`, `VITE_SUPABASE_PUBLISHABLE_KEY` (staging publishable), `VITE_UI_MODE` = `optin` | UNVERIFIED. The build guard **fails** a preview build that points at production |
| Vercel Production | **No change.** Before any later production deploy, confirm `VITE_API_URL` is `https://api.equest.kz` or empty, and `VITE_SUPABASE_URL` is the production URL | UNVERIFIED |
| Render staging | `FRONTEND_ORIGIN` **must add** the branch-alias origin above (comma-separated; keep the tutor alias only if that preview should keep working). Also `NODE_ENV=production`, `SUPABASE_URL`/`SUPABASE_PUBLISHABLE_KEY`/`SUPABASE_SECRET_KEY` (staging), `SUPABASE_JWT_AUDIENCE`, `GROQ_API_KEY` (staging key recommended), `GROQ_MODEL`, `KAZSTANDARD_LOOKUP_ENABLED`, `STAGING_AI_USAGE_LIMITS=true`, `GROQ_USAGE_DIAGNOSTICS=true`. `RENDER_GIT_COMMIT` is automatic | `FRONTEND_ORIGIN` VERIFIED as needing a change; others UNVERIFIED |
| Supabase staging Auth | Sign-ups ON, Email ON, Google ON (staging OAuth client), anonymous OFF, Site URL and Redirect URLs include the branch-alias origin | UNVERIFIED |
| Supabase staging DB | 33 migrations applied, Security Advisor clean, private storage buckets | UNVERIFIED |
| Google OAuth | Redirect URI `https://avalndchkvkoqxsnrvxm.supabase.co/auth/v1/callback`; QA accounts as test users | UNVERIFIED |

## Isolation (preview can reach only staging)

| Layer | Behaviour | Status |
|---|---|---|
| Build guard (`VERCEL_ENV=preview`) | A build with a production API or Supabase URL fails before deploy | VERIFIED (real Vite build, 4.1) |
| Runtime guard | A production build on any preview host shows a notice and makes 0 requests | VERIFIED (Chrome, 4.1) |
| CSP (`vercel.json`) | Preview hosts may connect only to the staging API and staging Supabase | VERIFIED in code and tests; live header UNVERIFIED (protected previews) |
| CORS (staging API) | Exact `FRONTEND_ORIGIN` list; others get 404. `https://equest.kz` is always allowed (hard-coded), which is not a data path | VERIFIED (probe) |
| Commit identity | API `/api/health` → `version.commit`; page `<meta name="engineerus-build">` | VERIFIED locally; live after deploy |

## Order

1. Owner decides whether this branch may take over the shared staging API (it serves the tutor-pipeline preview today).
2. Owner verifies the staging Supabase project and Google OAuth (tables above).
3. Owner approves the **push** of `integration/v12-phase4-1` (no merge).
4. Set the Render staging variables (add the branch alias to `FRONTEND_ORIGIN`). Deploy Render staging from the pushed commit.
5. Check the API:
   - `GET /api/health` → `version.commit` equals the commit and `source` = `render`;
   - a preflight from the branch alias → 204;
   - a preflight from `https://example.com` → refused.
6. Set or confirm the Vercel Preview variables. The push creates the preview.
7. Open the preview (signed in to Vercel). The meta tag shows the same commit and `env=preview`; the CSP lists staging origins only.
8. Run the smoke tests below, then the QA matrix (`build/v12-validation/phase4/STAGING-QA-PLAN.md` §5).

## Rollback (staging)

| Problem | Action |
|---|---|
| V12 issue | `?ui=legacy` per user, or Preview `VITE_UI_MODE=legacy` and redeploy |
| Frontend issue | Redeploy the previous preview |
| Backend issue | Render "Rollback" to the previous staging deploy; restore the previous `FRONTEND_ORIGIN` (API routes are additive, so older frontends keep working) |
| AI cost or limit issue | Unset `STAGING_AI_USAGE_LIMITS` or suspend the staging service |
| Data | No schema change. Staging test data can be removed by the owner. Production is never touched |

## Smoke tests right after deployment (test accounts only)

- [ ] Health: commit matches; `source` = `render`.
- [ ] Preview page meta: commit matches; `env=preview`.
- [ ] Network tab: requests go only to the preview origin, the staging API and staging Supabase.
- [ ] `git-main` alias shows the environment notice and makes no production requests; `equest.kz` unchanged.
- [ ] Email sign-up of a new test account; confirmation; profile and XP initialised.
- [ ] Google sign-in returns to the preview alias.
- [ ] Messages: A blocks B → reload → still blocked; unblock → reload → not blocked; B cannot see A's block.
- [ ] Tutor: one question in each of the five modules; the rate-limit and size-limit messages appear when exceeded.
- [ ] Mobile: four tabs (Home · Quests · Tutor · More) in RU/KK/EN.
- [ ] CORS: a request from another origin is refused.
