# Engineerus Quest V12 — Phase 6 inventory: Projects, Recruitment, EngiMatch (before redesign)

This was a read-only audit, written before any Phase 6 UI work. It records only what exists.

## Routes and state owners

| Destination | Tab id | Component (state owner) | Props from App |
|---|---|---|---|
| Projects | `projects` | `ProjectsTab` | `authenticated`, `lang`, `onRequireAuth`, `onOpenConversation(id)` (opens Messages with that conversation) |
| Project roles / recruitment (inside a project) | — | `ProjectRecruitmentPanel` (own state) | `project`, `owner`, `taxonomies`, `lang`, `onOpenConversation` |
| My applications and invitations (Projects → "Заявки") | — | `ProjectRequestsPanel` (own state) | `lang`, `onOpenConversation` |
| EngiMatch (standalone) | `engimatch` | `EngiMatchTab` | `authenticated`, `lang`, `onRequireAuth` |
| EngiMatch (AI Tutor module) | `ai` + module `engi_match` | `AIAssistantTab` (unchanged by Phase 6) | — |

**EngiMatch has two independent entry points that must both remain:**
- the standalone page: sidebar, More sheet, Ctrl/⌘K;
- the fifth module of the Tutor switcher (Tutor AI · MaterialSwap · PatentCraft · EngiLegal · EngiMatch). Its link "Открыть раздел EngiMatch" opens the standalone page.

They share no state.

## Data model (`src/types.ts`)

- **Project** (`ProjectSummary` / `MyProject` for the owner):
  - `title`, `description`, `primary_discipline`, `owner`, dates;
  - **status** `draft | open | in_progress | completed | cancelled | archived`;
  - owner-only fields: `owner_id`, `primary_discipline_id`, **visibility** `private | authenticated | public`.
- **Role:**
  - `title`, `description`, `discipline`;
  - `positions_total`, `positions_filled`, `positions_available`;
  - **status** `open | filled | closed`;
  - `skills[]` (`required | optional`, `weight` 1–100).
- **Application** (`note`, `applicant`, `role` → project) and **invitation** (`invitee`, `inviter`, `note`, `expires_at`):
  - application status `pending | accepted | rejected | withdrawn | cancelled`;
  - invitation status `pending | accepted | rejected | cancelled`. Expiry is computed client-side as "pending and `expires_at` passed".
- **EngiMatch result:**
  - `score` (0–100), `scoring_version: engi-match-v1`;
  - `matched_required_skills`, `missing_required_skills`, `matched_optional_skills`;
  - `discipline_match`, `shared_tools`, `shared_interests`, `shared_languages`;
  - `reasons[]`, `explanation`;
  - plus `profile` (teammate mode) or `project` + `role` (project mode).

## API (clients: `src/projects/projectApi.ts`, `src/engimatch/engimatchApi.ts`, `profileApi.searchProfiles`, `directChatApi.createDirectConversation`)

| Action | Endpoint |
|---|---|
| Taxonomies | `GET /api/profile-taxonomies` |
| My projects (paged, limit 12) | `GET /api/me/projects?limit&cursor` |
| Discover (query, discipline, status open / in_progress / completed, paged) | `GET /api/projects?…` |
| Create / load / update / archive | `POST /api/projects`, `GET /api/projects/:id`, `PATCH /api/projects/:id`, `DELETE /api/projects/:id` (archive) |
| Roles: list / create / update / close | `GET` and `POST /api/projects/:id/roles`, `PATCH` and `DELETE /api/project-roles/:id` |
| Apply / my applications / project applications | `POST /api/project-roles/:id/applications`, `GET /api/me/project-applications`, `GET /api/projects/:id/applications` |
| Application accept / reject / withdraw | `POST /api/project-applications/:id/{accept,reject,withdraw}` |
| Invite / my invitations / project invitations | `POST /api/project-roles/:id/invitations`, `GET /api/me/project-invitations`, `GET /api/projects/:id/invitations` |
| Invitation accept / reject / cancel | `POST /api/project-invitations/:id/{accept,reject,cancel}` |
| Invite candidates | `GET /api/profiles?available=true&limit=25` |
| Message a collaborator | `POST /api/direct-conversations` (`target_profile_id`, `project_id`) |
| EngiMatch teammates / projects | `GET /api/project-roles/:roleId/matches?limit=12&min_score=0`, `GET /api/engimatch/projects?…` |

## Actions, permissions and states

### ProjectsTab

- **Guest:** sign-in screen.
- **Views:** Mine | Discover | Requests (`aria-pressed` toggles).
- **Initial load:** taxonomies, my projects and the first discovery page in parallel. Failure shows one generic error.
- **Create:** form with title (required, ≤120), description (≤5000), discipline, status (any of the 6), visibility (3). It creates, refreshes Mine, opens the new project and shows the notice "Проект создан".
- **Open project:** `loadProject`. The **owner** is detected by `'owner_id' in project`.
- **Owner actions:**
  - **Edit** (same form; save → refresh → notice);
  - **Archive** (DELETE → status `archived`; disabled when already archived). There is **no confirmation dialog** and **no hard delete**.
- **Discover:** filters (search text, discipline, status), Search button, "Показать ещё" with the cursor.
- **Mine:** "Показать ещё" with the cursor.
- **States:** generic loading text; empty texts (Mine offers Create); notices and errors as plain banners. There is **no Retry** button: the user repeats the action.

### ProjectRecruitmentPanel (inside an open project)

- **Loads:** roles; applications (owner: the project's; member: their own, filtered to this project); invitations and invite candidates (owner only).
- **Owner:**
  - **Add role** (only when the project is draft, open or in progress);
  - **Edit role** (status open / closed; "filled" is system-only);
  - **Close recruitment** (disabled when closed);
  - **Invite** (open roles: choose an available profile plus a note);
  - per application: **Accept / Reject** (pending), **Message** (accepted);
  - sent invitations: **Cancel** (pending), **Message** (accepted).
- **Member:**
  - own application status for the role, plus **Message coordinator** when accepted;
  - otherwise **Apply** with a note when both the role and the project are open;
  - otherwise the role status is shown.
- **Notices:** success notices are **English-only literals** in the legacy code ("Role created.", "Application sent.", …). The error is one generic localised message.

### ProjectRequestsPanel

- **My applications:** project, role, status; **Withdraw** (pending), **Message coordinator** (accepted).
- **My invitations:** project, role, status (or "Истекло"); **Accept** (pending and not expired), **Reject** (pending), **Message** (accepted).

### EngiMatchTab (standalone)

- **Guest:** sign-in screen.
- **Modes:** Find teammate | Find project.
- **Teammate mode:**
  1. choose one of **my open projects** (`listMyProjects` limit 25, filtered to `open`);
  2. choose one of its **open roles with available positions**;
  3. press Find. Results show name, discipline, reasons, missing required skills, score / 100, and **Invite to team** (note "EngiMatch verified match"; per-row guard against double submit; the list refreshes).
- **Project mode:** loads automatically. Results show project, role, reasons, missing skills, score, and **Apply** (same guard).
- **States:** loading; empty ("before search", "no teammates", "no roles"); one error banner. The method note shows `engi-match-v1`.

## Phase 6 approach

- Same as Phases 4–5. Each state owner (`ProjectsTab`, `ProjectRecruitmentPanel`, `ProjectRequestsPanel`, `EngiMatchTab`) gets an optional `renderV12` render prop that receives a typed controller **after all hooks**.
- The legacy JSX stays byte-identical and remains the production path.
- V12 views are mounted only through DEV-only chrome slots.
- The Tutor's five-module switcher and its EngiMatch link are not touched.
