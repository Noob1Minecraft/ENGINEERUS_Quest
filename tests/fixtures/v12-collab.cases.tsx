// Test cases for tests/v12-collab.test.ts (Phase 6).
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { JSDOM } from 'jsdom';
import type { EngiMatchController, ProjectsController, RecruitmentController, RequestsController } from '../../src/components/collabController';
import type { EngiMatchTeammate, Language, MyProject, ProjectApplication, ProjectInvitation, ProjectRole, ProjectSummary } from '../../src/types';
import { ProjectsTab } from '../../src/components/ProjectsTab';
import { ProjectRecruitmentPanel } from '../../src/components/ProjectRecruitmentPanel';
import { EngiMatchTab } from '../../src/components/EngiMatchTab';
import { localizeNotice, ProjectsV12, RecruitmentV12, RequestsV12 } from '../../src/design/v12/collab/ProjectsV12';
import { EngiMatchV12 } from '../../src/design/v12/collab/EngiMatchV12';
import { COLLAB_COPY } from '../../src/design/v12/collab/collabCopy';

const read = (file: string) => readFileSync(path.resolve(file), 'utf8').replace(/\r\n/g, '\n');
const sha = (text: string) => createHash('sha256').update(text).digest('hex');
const noop = () => undefined;
const dom = (element: React.ReactElement) => new JSDOM(renderToStaticMarkup(element)).window.document;
const tax = (id: string) => ({ id, slug: id, label_ru: `ru-${id}`, label_kk: `kk-${id}`, label_en: `en-${id}` });
const owner = { id: 'me', username: 'me', display_name: 'Me', avatar_url: null };
const other = { id: 'o1', username: 'aigerim', display_name: 'Aigerim', avatar_url: null };
const summary = (id: string, status: ProjectSummary['status'], o = other): ProjectSummary => ({ id, title: `Project ${id}`, description: `Brief ${id}`, primary_discipline: tax('d1'), status, owner: o, created_at: '2026-12-10T09:00:00.000Z', updated_at: '2026-12-10T09:00:00.000Z' });
const mine = (id: string, status: ProjectSummary['status']): MyProject => ({ ...summary(id, status, owner), owner_id: 'me', primary_discipline_id: 'd1', visibility: 'authenticated' });
const role = (id: string, status: ProjectRole['status'], filled = 0, total = 2): ProjectRole => ({ id, project_id: 'p1', title: `Role ${id}`, description: '', discipline_id: 'd1', discipline: tax('d1'), positions_total: total, positions_filled: filled, positions_available: total - filled, status, skills: [{ skill: tax('s1'), requirement: 'required', weight: 50 }], created_at: '', updated_at: '' });
const application = (id: string, status: ProjectApplication['status'], roleId = 'r1'): ProjectApplication => ({ id, project_id: 'p1', role_id: roleId, applicant_id: 'a1', applicant: other, role: { id: roleId, project_id: 'p1', title: `Role ${roleId}`, status: 'open', project: { id: 'p1', owner_id: 'o1', title: 'Project p1', status: 'open' } }, note: 'note', status, created_at: '', updated_at: '', decided_at: null });
const invitation = (id: string, status: ProjectInvitation['status'], expires: string): ProjectInvitation => ({ id, project_id: 'p1', role_id: 'r1', invitee_id: 'me', inviter_id: 'o1', invitee: owner, inviter: other, role: application('x', 'pending').role, note: '', status, expires_at: expires, created_at: '', updated_at: '', decided_at: null });

// Base controllers taken from the real components (legacy copy and handlers), then overridden.
function projectsBase(lang: Language): ProjectsController {
  let captured: ProjectsController | undefined;
  renderToStaticMarkup(<ProjectsTab authenticated lang={lang} onRequireAuth={noop} renderV12={{ projects: c => { captured = c; return null; }, recruitment: () => null, requests: () => null }} />);
  return captured!;
}
function recruitmentBase(lang: Language): RecruitmentController {
  let captured: RecruitmentController | undefined;
  renderToStaticMarkup(<ProjectRecruitmentPanel project={summary('p1', 'open')} owner={false} taxonomies={{ disciplines: [tax('d1')], skills: [tax('s1')], tools: [], interests: [] }} lang={lang} renderV12={c => { captured = c; return null; }} />);
  return captured!;
}
function engimatchBase(lang: Language): EngiMatchController {
  let captured: EngiMatchController | undefined;
  renderToStaticMarkup(<EngiMatchTab authenticated lang={lang} onRequireAuth={noop} renderV12={c => { captured = c; return null; }} />);
  return captured!;
}

/* ----------------------------------------------------------- preserved */

test('legacy Projects, Recruitment, Requests and EngiMatch JSX are byte-identical to Phase 5', () => {
  const p = read('src/components/ProjectsTab.tsx');
  const r = read('src/components/ProjectRecruitmentPanel.tsx');
  const e = read('src/components/EngiMatchTab.tsx');
  assert.equal(sha(p.slice(p.indexOf('  if (!authenticated) {\n    return (\n      <section className="eq-collab-guest">'))), 'dfe2fedfb937faa4c150ed4dcaf3534840f564f6e4f47794c68b1d2fa856d2b5');
  assert.equal(sha(r.slice(r.indexOf('  if (loading) return <LoadingState label={copy.loading} />;\n  return (\n    <section className="eq-recruitment"'), r.indexOf('export function ProjectRequestsPanel'))), '75c4e97e3cc39764ae27519d4d22d7a701b44c93bc834aeb45abba7da19e33d0');
  assert.equal(sha(r.slice(r.indexOf('  if (loading) return <LoadingState label={copy.loading} />;\n  return <section className="eq-requests"'))), '5758e6c87ec965e4d04947717f8457fc42806c37566f7e92570a4d17953aa797');
  assert.equal(sha(e.slice(e.indexOf('  if (!authenticated) return <section className="eq-collab-guest">'))), '17ff1c05d88b67a9a35519875e77605384d4e1716d88d5b62aa1f4036c06e40a');
});

test('controllers call the existing handlers with the legacy arguments and notices', () => {
  const p = read('src/components/ProjectsTab.tsx');
  for (const call of ['setMode: (value) => { setMode(value); setSelected(null); setCreating(false); }', 'submitCreate: (event) => { void submitCreate(event); }', 'submitEdit: (event) => { void submitEdit(event); }', 'archive: () => { void archiveSelected(); }', "const owned = Boolean(selected && 'owner_id' in selected);"]) assert.ok(p.includes(call), call);
  const r = read('src/components/ProjectRecruitmentPanel.tsx');
  for (const call of ["canAddRole: owner && ['draft', 'open', 'in_progress'].includes(project.status)", "void action(() => closeProjectRole(role.id), 'Role closed.')", "void action(() => inviteToProjectRole(role.id, invitees[role.id], notes[`invite-${role.id}`] ?? ''), 'Invitation sent.')", "void action(() => applyToProjectRole(role.id, notes[role.id] ?? ''), 'Application sent.')", "void action(() => acceptProjectApplication(application.id), 'Application accepted.')", 'void action(() => withdrawProjectApplication(application.id))', 'void action(() => acceptProjectInvitation(invitation.id))']) assert.ok(r.includes(call), call);
  const e = read('src/components/EngiMatchTab.tsx');
  for (const call of ['setRoleId: (id) => { setRoleId(id); setSearched(false); }', 'findTeammates: () => { void loadTeammates(); }', 'invite: (match) => { void invite(match); }', 'apply: (match) => { void apply(match); }']) assert.ok(e.includes(call), call);
});

test('EngiMatch keeps both entry points and the Tutor keeps its five modules in order', () => {
  const app = read('src/App.tsx');
  assert.match(app, /\{activeTab === 'engimatch' && \(\n\s+<EngiMatchTab /, 'standalone destination still rendered by App');
  assert.match(read('src/components/appNavigation.tsx'), /id: 'engimatch'/, 'navigation entry kept');
  const tutor = read('src/components/AIAssistantTab.tsx');
  const block = tutor.slice(tutor.indexOf('const MODULE_CONFIG'), tutor.indexOf('};', tutor.indexOf('const MODULE_CONFIG')));
  assert.deepEqual([...block.matchAll(/^\s{2}(\w+): \{ label: '([^']+)'/gm)].map(m => m[2]), ['TUTOR AI', 'MaterialSwap', 'PatentCraft', 'EngiLegal', 'EngiMatch']);
  assert.match(read('src/design/v12/tutor/TutorV12.tsx'), /onNavigate\('engimatch'\)/, 'Tutor link to the standalone page kept');
  const v12 = read('src/design/v12/collab/EngiMatchV12.tsx');
  assert.doesNotMatch(v12, /onNavigate\('ai'/, 'no misleading deep link into the Tutor module');
  assert.doesNotMatch(v12, /from '[^']*(?:AIAssistantTab|tutor\/)[^']*'/, 'standalone page imports nothing from the Tutor (not merged)');
});

test('App mounts the V12 collaboration pages only through DEV-only chrome slots', () => {
  const app = read('src/App.tsx');
  assert.match(app, /const ProjectsPage = v11Chrome\?\.Projects;/);
  assert.match(app, /const EngiMatchPage = v11Chrome\?\.EngiMatch;/);
  assert.match(app, /\.\.\.\(ProjectsPage && ProjectRecruitmentView && ProjectRequestsView \? \{ renderV12: \{/);
  assert.match(app, /\.\.\.\(EngiMatchPage \? \{ renderV12: \(controller: EngiMatchController\) =>/);
  const chrome = read('src/design/v12/app/ApplicationChromeV12.tsx');
  for (const slot of ['Projects: ProjectsV12,', 'ProjectRecruitment: RecruitmentV12,', 'ProjectRequests: RequestsV12,', 'EngiMatch: EngiMatchV12,']) assert.ok(chrome.includes(slot), slot);
});

/* -------------------------------------------------------------- projects */

const projects = (overrides: Partial<ProjectsController> = {}): ProjectsController => ({
  ...projectsBase('en'), mine: [mine('m1', 'open'), mine('m2', 'archived')], discovered: [summary('d1', 'open')], loading: false,
  taxonomies: { disciplines: [tax('d1')], skills: [], tools: [], interests: [] }, ...overrides,
});

test('projects: tabs, cards with real statuses, owner-only edit/archive', () => {
  const list = dom(<ProjectsV12 controller={projects()} />);
  assert.deepEqual([...list.querySelectorAll('[role="tab"]')].map(tab => tab.getAttribute('aria-selected')), ['true', 'false', 'false']);
  assert.deepEqual([...list.querySelectorAll('.v12-project-card .v12-badge')].map(badge => badge.textContent), ['Open', 'Archived']);
  const owned = dom(<ProjectsV12 controller={projects({ selected: mine('m2', 'archived'), isOwner: true })} />);
  const actions = [...owned.querySelectorAll('.v12-project-detail__actions button')];
  assert.deepEqual(actions.map(button => button.textContent), ['Edit', 'Archive']);
  assert.equal(actions[1].hasAttribute('disabled'), true, 'archive disabled when already archived');
  assert.ok(owned.querySelector('.v12-project-detail__archived'));
  const foreign = dom(<ProjectsV12 controller={projects({ selected: summary('d1', 'open'), isOwner: false })} />);
  assert.equal(foreign.querySelector('.v12-project-detail__actions'), null, 'no owner actions on other people’s projects');
});

test('projects: create form limits, discover filters, loading/empty/error/guest states', () => {
  const creating = dom(<ProjectsV12 controller={projects({ creating: true })} />);
  assert.equal(creating.querySelector('input[maxlength="120"]')?.hasAttribute('required'), true);
  assert.ok(creating.querySelector('textarea[maxlength="5000"]'));
  assert.equal(creating.querySelector('.v12-collab__form button[type="submit"]')?.hasAttribute('disabled'), true, 'save disabled without a title');
  assert.equal(creating.querySelectorAll('.v12-collab__form select').length, 3);
  const discover = dom(<ProjectsV12 controller={projects({ mode: 'discover', hasMoreDiscover: true })} />);
  const statusOptions = [...discover.querySelectorAll('.v12-collab__filters select')][1].querySelectorAll('option');
  assert.deepEqual([...statusOptions].map(option => option.getAttribute('value')), ['', 'open', 'in_progress', 'completed'], 'only statuses the API filter accepts');
  assert.ok(discover.querySelector('.v12-collab__more button'));
  assert.ok(dom(<ProjectsV12 controller={projects({ loading: true, mine: [] })} />).querySelector('.v12-collab__skeleton[role="status"]'));
  assert.ok(dom(<ProjectsV12 controller={projects({ mine: [] })} />).querySelector('.v12-collab__empty button'), 'empty Mine offers Create');
  assert.ok(dom(<ProjectsV12 controller={projects({ error: 'boom' })} />).querySelector('[role="alert"]'));
  const guest = dom(<ProjectsV12 controller={projects({ authenticated: false })} />);
  assert.equal(guest.querySelector('[role="tab"]'), null);
  assert.ok([...guest.querySelectorAll('button')].some(button => button.textContent === 'Sign in'));
});

/* ----------------------------------------------------------- recruitment */

const recruitment = (overrides: Partial<RecruitmentController> = {}): RecruitmentController => ({
  ...recruitmentBase('en'), loading: false, roles: [role('r1', 'open'), role('r2', 'closed'), role('r3', 'filled', 2, 2)], ...overrides,
});

test('recruitment: owner sees role management, invites only on open roles, decisions only on pending applications', () => {
  const apps = [application('a1', 'pending'), application('a2', 'accepted')];
  const d = dom(<RecruitmentV12 controller={recruitment({ owner: true, canAddRole: true, candidates: [], applicationsForRole: id => id === 'r1' ? apps : [] })} />);
  assert.ok([...d.querySelectorAll('.v12-recruit__head button')].some(button => button.textContent === 'Add role'));
  const roles = [...d.querySelectorAll('.v12-role')];
  assert.ok(roles[0].querySelector('.v12-role__invite'));
  assert.equal(roles[1].querySelector('.v12-role__invite'), null, 'closed role: no invite');
  assert.equal([...roles[1].querySelectorAll('button')].find(button => button.textContent === 'Close recruitment')?.hasAttribute('disabled'), true);
  const rows = [...roles[0].querySelectorAll('.v12-request')];
  assert.deepEqual([...rows[0].querySelectorAll('button')].map(button => button.textContent), ['Accept', 'Reject']);
  assert.deepEqual([...rows[1].querySelectorAll('button')].map(button => button.textContent), ['Message']);
  const locked = dom(<RecruitmentV12 controller={recruitment({ owner: true, canAddRole: false })} />);
  assert.equal(locked.querySelector('.v12-recruit__head button'), null, 'no Add role outside draft/open/in-progress');
});

test('recruitment: members apply only when role and project are open; own status otherwise', () => {
  const open = dom(<RecruitmentV12 controller={recruitment({ owner: false, applicationsForRole: () => [] })} />);
  const roles = [...open.querySelectorAll('.v12-role')];
  assert.ok(roles[0].querySelector('.v12-role__apply'));
  assert.equal(roles[1].querySelector('.v12-role__apply'), null);
  assert.equal(open.querySelector('.v12-role__owner'), null, 'no owner controls for members');
  const busy = dom(<RecruitmentV12 controller={recruitment({ owner: false, project: summary('p1', 'in_progress'), applicationsForRole: () => [] })} />);
  assert.equal(busy.querySelector('.v12-role__apply'), null, 'project not open: cannot apply');
  const applied = dom(<RecruitmentV12 controller={recruitment({ owner: false, applicationsForRole: id => id === 'r1' ? [application('a', 'accepted')] : [] })} />);
  assert.match(applied.querySelector('.v12-role__mine')?.textContent ?? '', /Accepted/);
  assert.ok([...applied.querySelectorAll('.v12-role__mine button')].some(button => button.textContent === 'Message coordinator'));
});

test('recruitment: legacy English notices are shown localised', () => {
  assert.equal(localizeNotice('Application sent.', COLLAB_COPY.ru), 'Заявка отправлена.');
  assert.equal(localizeNotice('Role closed.', COLLAB_COPY.kk), 'Рөлге қабылдау жабылды.');
  assert.equal(localizeNotice('Something new', COLLAB_COPY.ru), 'Something new', 'unknown notices pass through');
  const legacyNotices = [...read('src/components/ProjectRecruitmentPanel.tsx').matchAll(/'((?:Role|Invitation|Application)[^']*\.)'/g)].map(match => match[1]);
  assert.ok(legacyNotices.length >= 8);
  for (const notice of new Set(legacyNotices)) for (const lang of ['ru', 'kk', 'en'] as Language[]) assert.ok(COLLAB_COPY[lang].noticeMap[notice], `${lang}: ${notice}`);
});

test('requests: expired invitations cannot be accepted; pending applications can be withdrawn', () => {
  const base = recruitmentBase('en');
  const controller: RequestsController = {
    lang: 'en', copy: base.copy, loading: false, error: '', busyId: null, notice: '', withdraw: noop, acceptInvitation: noop, rejectInvitation: noop, openConversation: noop,
    applications: [application('a1', 'pending')],
    invitations: [invitation('i1', 'pending', '2099-01-01T00:00:00.000Z'), invitation('i2', 'pending', '2000-01-01T00:00:00.000Z')],
  };
  const d = dom(<RequestsV12 controller={controller} />);
  const [fresh, expired] = [...d.querySelectorAll('.v12-my-requests__group')[1].querySelectorAll('.v12-request')];
  assert.deepEqual([...fresh.querySelectorAll('button')].map(button => button.textContent), ['Accept', 'Reject']);
  assert.deepEqual([...expired.querySelectorAll('button')].map(button => button.textContent), ['Reject']);
  assert.match(expired.textContent ?? '', /Expired/);
  assert.deepEqual([...d.querySelectorAll('.v12-my-requests__group')[0].querySelectorAll('button')].map(button => button.textContent), ['Withdraw']);
});

/* --------------------------------------------------------------- engimatch */

const teammate = (score: number): EngiMatchTeammate => ({
  score, scoring_version: 'engi-match-v1', matched_required_skills: ['FEA'], missing_required_skills: ['Statics'], matched_optional_skills: [], discipline_match: true,
  shared_tools: ['ANSYS'], shared_interests: [], shared_languages: [], reasons: ['Has FEA'], explanation: '',
  profile: { id: 'p1', username: 'dana', display_name: 'Dana', avatar_url: null, university_name: 'SU', primary_discipline: tax('d1'), bio: null, portfolio_url: null, available_for_projects: true, skills: [], tools: [], interests: [] } as unknown as EngiMatchTeammate['profile'],
});

test('engimatch: steps, real score and evidence, invite state, guest', () => {
  const base = engimatchBase('en');
  const before = dom(<EngiMatchV12 controller={{ ...base }} onNavigate={noop} />);
  assert.equal(before.querySelectorAll('.v12-match__controls select')[1].hasAttribute('disabled'), true, 'role select waits for a project');
  assert.equal(before.querySelector('.v12-collab__empty h3')?.textContent, base.copy.beforeSearch);
  const results = dom(<EngiMatchV12 controller={{ ...base, projectId: 'x', roleId: 'r', searched: true, teammates: [teammate(86.4)], acted: new Set(['p1']) }} onNavigate={noop} />);
  assert.equal(results.querySelector('[role="progressbar"]')?.getAttribute('aria-valuetext'), '86 / 100');
  assert.match(results.querySelector('.v12-match-card__missing')?.textContent ?? '', /Statics/);
  assert.match(results.querySelector('.v12-match-card__shared')?.textContent ?? '', /ANSYS/);
  const button = results.querySelector('.v12-match-card__action button');
  assert.equal(button?.textContent, COLLAB_COPY.en.invited);
  assert.equal(button?.hasAttribute('disabled'), true);
  const guest = dom(<EngiMatchV12 controller={{ ...base, authenticated: false }} onNavigate={noop} />);
  assert.equal(guest.querySelector('.v12-match__controls'), null);
});

/* ------------------------------------------------ interactive (real owners) */

async function mount(element: React.ReactElement, stub: (url: string, init?: RequestInit) => Promise<Response>) {
  const window = new JSDOM('<html><body><div id="root"></div></body></html>', { url: 'http://localhost/' }).window;
  const saved = new Map<string, PropertyDescriptor | undefined>();
  const globals: Record<string, unknown> = { window, document: window.document, HTMLElement: window.HTMLElement, Node: window.Node, IS_REACT_ACT_ENVIRONMENT: true, fetch: (url: string, init?: RequestInit) => stub(String(url), init) };
  for (const [key, value] of Object.entries(globals)) { saved.set(key, Object.getOwnPropertyDescriptor(globalThis, key)); Object.defineProperty(globalThis, key, { configurable: true, writable: true, value }); }
  Object.assign(window.HTMLElement.prototype, { attachEvent() {}, detachEvent() {} });
  const root = createRoot(window.document.getElementById('root')!);
  await act(async () => root.render(element));
  const settle = async () => { for (let i = 0; i < 5; i++) await act(async () => { await new Promise(resolve => setTimeout(resolve, 0)); }); };
  await settle();
  const cleanup = async () => {
    await act(async () => root.unmount());
    window.close();
    for (const [key, descriptor] of saved) { if (descriptor) Object.defineProperty(globalThis, key, descriptor); else delete (globalThis as Record<string, unknown>)[key]; }
  };
  return { doc: window.document, window, settle, cleanup };
}
const json = (payload: unknown, status = 200) => new Response(JSON.stringify(payload), { status, headers: { 'Content-Type': 'application/json' } });
type Call = { method: string; url: string; body?: unknown };
const record = (calls: Call[], url: string, init?: RequestInit) => { const method = init?.method ?? 'GET'; calls.push({ method, url, body: typeof init?.body === 'string' ? JSON.parse(init.body) : undefined }); return method; };

test('V12 project creation goes through the original submitCreate (same request body)', async () => {
  const calls: Call[] = [];
  const stub = async (url: string, init?: RequestInit) => {
    const method = record(calls, url, init);
    if (url.startsWith('/api/profile-taxonomies')) return json({ disciplines: [tax('d1')], skills: [], tools: [], interests: [] });
    if (url.startsWith('/api/me/projects')) return json({ projects: [], next_cursor: null });
    if (/^\/api\/projects\/[^/]+\/roles/.test(url)) return json({ roles: [] });
    if (/^\/api\/projects\/[^/]+\/(applications|invitations)/.test(url)) return json({ applications: [], invitations: [] });
    if (url.startsWith('/api/projects?') && method === 'GET') return json({ projects: [], next_cursor: null });
    if (url === '/api/projects' && method === 'POST') return json({ project: { ...mine('new', 'draft'), title: 'Bridge' } });
    return json({ roles: [], applications: [], invitations: [], profiles: [] });
  };
  let latest: ProjectsController | null = null;
  const view = await mount(<ProjectsTab authenticated lang="en" onRequireAuth={noop} renderV12={{ projects: c => { latest = c; return <ProjectsV12 controller={c} />; }, recruitment: c => <RecruitmentV12 controller={c} />, requests: c => <RequestsV12 controller={c} /> }} />, stub);
  try {
    await act(async () => (view.doc.querySelector('.v12-page-header .v12-button--primary') as HTMLButtonElement).click());
    // React DOM here was loaded before jsdom and ignores synthetic input events; set the title through the
    // same state path the field's onChange uses (controller.setForm), then submit with the real button.
    await act(async () => latest!.setForm({ ...latest!.form, title: '  Bridge  ' }));
    assert.equal((view.doc.querySelector('.v12-collab__form input[maxlength="120"]') as HTMLInputElement).value, '  Bridge  ');
    await act(async () => (view.doc.querySelector('.v12-collab__form button[type="submit"]') as HTMLButtonElement).click());
    await view.settle();
    const post = calls.find(call => call.method === 'POST');
    assert.deepEqual(post?.body, { title: 'Bridge', description: '', primary_discipline_id: null, status: 'draft', visibility: 'private' }, 'trimmed title and legacy defaults');
    assert.match(view.doc.querySelector('[role="status"]')?.textContent ?? '', /Project created/);
    assert.equal(view.doc.querySelector('.v12-project-detail__title')?.textContent, 'Bridge');
  } finally { await view.cleanup(); }
});

test('V12 EngiMatch invite goes through the original handler (note, refresh, done state)', async () => {
  const calls: Call[] = [];
  const stub = async (url: string, init?: RequestInit) => {
    record(calls, url, init);
    if (url.startsWith('/api/me/projects')) return json({ projects: [mine('p1', 'open'), mine('p2', 'draft')], next_cursor: null });
    if (url.startsWith('/api/projects/p1/roles')) return json({ roles: [role('r1', 'open'), role('r2', 'filled', 2, 2)] });
    if (url.startsWith('/api/project-roles/r1/matches')) return json({ matches: [teammate(80)], scoring_version: 'engi-match-v1', candidate_pool_limited_to: 25 });
    if (url === '/api/project-roles/r1/invitations') return json({ invitation: invitation('i', 'pending', '2099-01-01T00:00:00.000Z') });
    if (url.startsWith('/api/engimatch/projects')) return json({ matches: [], scoring_version: 'engi-match-v1', candidate_pool_limited_to: 25 });
    return json({}, 404);
  };
  const view = await mount(<EngiMatchTab authenticated lang="en" onRequireAuth={noop} renderV12={c => <EngiMatchV12 controller={c} onNavigate={noop} />} />, stub);
  try {
    const selects = () => [...view.doc.querySelectorAll('.v12-match__controls select')] as HTMLSelectElement[];
    assert.deepEqual([...selects()[0].options].map(option => option.value), ['', 'p1'], 'only open projects, as legacy');
    const choose = async (select: HTMLSelectElement, value: string) => {
      await act(async () => { Object.getOwnPropertyDescriptor(view.window.HTMLSelectElement.prototype, 'value')!.set!.call(select, value); select.dispatchEvent(new view.window.Event('change', { bubbles: true })); });
      await view.settle();
    };
    await choose(selects()[0], 'p1');
    assert.deepEqual([...selects()[1].options].map(option => option.value), ['', 'r1'], 'only open roles with free positions, as legacy');
    await choose(selects()[1], 'r1');
    await act(async () => (view.doc.querySelector('.v12-match__controls button[type="submit"]') as HTMLButtonElement).click());
    await view.settle();
    await act(async () => (view.doc.querySelector('.v12-match-card__action button') as HTMLButtonElement).click());
    await view.settle();
    const post = calls.find(call => call.method === 'POST');
    assert.equal(post?.url, '/api/project-roles/r1/invitations');
    assert.deepEqual(post?.body, { invitee_id: 'p1', note: 'EngiMatch verified match' });
    assert.equal(calls.filter(call => call.url.startsWith('/api/project-roles/r1/matches')).length, 2, 'list refreshed after inviting');
    assert.equal(view.doc.querySelector('.v12-match-card__action button')?.textContent, COLLAB_COPY.en.invited);
  } finally { await view.cleanup(); }
});

/* ---------------------------------------------------------------- copy, CSS */

test('RU/KK/EN copy parity, production CSS exclusions, localhost-only fixture', () => {
  const keys = Object.keys(COLLAB_COPY.en).sort();
  for (const lang of ['ru', 'kk'] as Language[]) assert.deepEqual(Object.keys(COLLAB_COPY[lang]).sort(), keys);
  for (const lang of ['ru', 'kk'] as Language[]) assert.deepEqual(Object.keys(COLLAB_COPY[lang].noticeMap).sort(), Object.keys(COLLAB_COPY.en.noticeMap).sort());
  const css = read('src/index.css');
  for (const file of ['../tests/v12-collab.test.ts', '../tests/fixtures/v12-collab.cases.tsx', '../docs/design/v12-collab-inventory.md', '../docs/design/v12-phase6.md', './components/collabController.ts']) assert.ok(css.includes(`@source not "${file}";`), file);
  const fixtures = read('src/design/v12/app/v12Fixtures.ts');
  assert.match(fixtures.slice(fixtures.indexOf('export function installCollabFixture')), /if \(!import\.meta\.env\.DEV \|\| !\['localhost', '127\.0\.0\.1', '\[::1\]'\]\.includes\(location\.hostname\)\) throw/);
});
