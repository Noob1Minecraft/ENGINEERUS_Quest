import React from 'react';
import {
  Archive, ArrowLeft, ArrowRight, BriefcaseBusiness, Check, Compass, Inbox, LockKeyhole, MessageCircle, Pencil, Plus, Search, Send,
  UserPlus, UserRound, Users, X,
} from 'lucide-react';
import type { ProjectsController, RecruitmentController, RequestsController } from '../../../components/collabController';
import type { Language, MyProject, ProjectApplication, ProjectInvitation, ProjectRole, ProjectStatus, ProjectSummary, TaxonomyItem } from '../../../types';
import { Alert, Badge, Button, Card, ConfirmScope, EmptyState, Input, PageHeader, ProgressBar, Select, Tabs, Textarea, useConfirm } from '../ui';
import { cx } from '../ui/utils';
import { COLLAB_COPY, type CollabCopy } from './collabCopy';

/* ------------------------------------------------------------- helpers */

export function taxonomyLabel(item: TaxonomyItem | null | undefined, lang: Language): string {
  if (!item) return '—';
  return item[`label_${lang}`] || item.label_ru || item.slug;
}

const KK_MONTHS = ['қаң.', 'ақп.', 'нау.', 'сәу.', 'мам.', 'мау.', 'шіл.', 'там.', 'қыр.', 'қаз.', 'қар.', 'жел.'];
export function formatDay(value: string, lang: Language): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  if (lang === 'kk') return `${date.getDate()} ${KK_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
  return date.toLocaleDateString(lang === 'ru' ? 'ru-RU' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Visual tone per existing project status (no new statuses). */
export const PROJECT_TONE: Record<ProjectStatus, 'neutral' | 'success' | 'accent' | 'ai' | 'danger'> = {
  draft: 'neutral', open: 'success', in_progress: 'accent', completed: 'ai', cancelled: 'danger', archived: 'neutral',
};
const ROLE_TONE = { open: 'success', filled: 'accent', closed: 'neutral' } as const;
const REQUEST_TONE = { pending: 'warning', accepted: 'success', rejected: 'danger', withdrawn: 'neutral', cancelled: 'neutral', expired: 'neutral' } as const;

const personName = (person: { display_name: string | null; username: string | null } | null | undefined) => person?.display_name || person?.username || 'Engineer';

/** Legacy recruitment notices are English literals; V12 shows the localised text for known ones. */
export function localizeNotice(notice: string, copy: CollabCopy): string {
  return copy.noticeMap[notice] ?? notice;
}

/* ============================================================= projects */

/** Destructive project, recruitment and request actions ask first (V12 confirmation, RU/KK/EN). */
export function ProjectsV12({ controller }: { controller: ProjectsController }) {
  return <ConfirmScope><ProjectsPage controller={controller} /></ConfirmScope>;
}

function ProjectsPage({ controller: c }: { controller: ProjectsController }) {
  const t = COLLAB_COPY[c.lang];
  if (!c.authenticated) {
    return (
      <div className="v12-root v12-page v12-collab">
        <PageHeader title={c.copy.title} description={c.copy.subtitle} />
        <div className="v12-collab__guest">
          <EmptyState icon={<LockKeyhole />} title={t.guestTitle} description={c.copy.signIn} actions={<Button variant="primary" onClick={c.requireAuth}>{c.copy.signInAction}</Button>} />
        </div>
      </div>
    );
  }
  const list: Array<ProjectSummary | MyProject> = c.mode === 'mine' ? c.mine : c.discovered;
  const showList = !c.selected && c.mode !== 'requests' && !c.creating;
  return (
    <div className="v12-root v12-page v12-collab">
      <PageHeader
        eyebrow={c.copy.workshop}
        title={c.copy.title}
        description={c.copy.subtitle}
        actions={<Button variant="primary" leadingIcon={<Plus />} onClick={c.startCreate}>{c.copy.create}</Button>}
      />
      <Tabs
        id="v12-projects"
        label={t.views}
        value={c.mode}
        onValueChange={value => c.setMode(value as ProjectsController['mode'])}
        items={[
          { id: 'mine', label: c.copy.mine, icon: <BriefcaseBusiness />, ...(c.loading && c.mine.length === 0 ? {} : { count: c.mine.length }) },
          { id: 'discover', label: c.copy.discover, icon: <Compass /> },
          { id: 'requests', label: c.copy.requests, icon: <Inbox /> },
        ]}
      />
      <div id={`v12-projects-panel-${c.mode}`} role="tabpanel" aria-labelledby={`v12-projects-tab-${c.mode}`} className="v12-collab__panel">
        {c.notice && <Alert tone="success" live>{c.notice}</Alert>}
        {c.error && <Alert tone="danger" live>{c.error}</Alert>}

        {c.creating && <ProjectForm c={c} t={t} mode="create" />}
        {c.selected && <ProjectDetailView c={c} t={t} />}

        {c.mode === 'discover' && !c.selected && !c.creating && <DiscoverFilters c={c} t={t} />}
        {c.mode === 'requests' && !c.selected && c.requests}

        {showList && (c.loading && list.length === 0
          ? <div className="v12-collab__skeleton" role="status" aria-label={c.copy.loading}><i /><i /><i /><i /></div>
          : list.length === 0
            ? (
              <div className="v12-collab__empty">
                <EmptyState
                  icon={c.mode === 'mine' ? <BriefcaseBusiness /> : <Compass />}
                  title={c.mode === 'mine' ? c.copy.emptyMine : c.copy.emptyDiscover}
                  actions={c.mode === 'mine' ? <Button variant="primary" leadingIcon={<Plus />} onClick={c.startCreate}>{c.copy.create}</Button> : undefined}
                />
              </div>
            )
            : (
              <ul className="v12-project-grid" role="list">
                {list.map(project => <li key={project.id}><ProjectCardV12 c={c} t={t} project={project} /></li>)}
              </ul>
            ))}

        {showList && ((c.mode === 'mine' && c.hasMoreMine) || (c.mode === 'discover' && c.hasMoreDiscover)) && (
          <div className="v12-collab__more">
            <Button variant="secondary" loading={c.loading} onClick={c.mode === 'mine' ? c.loadMoreMine : c.loadMoreDiscover}>{c.copy.loadMore}</Button>
          </div>
        )}
      </div>
    </div>
  );
}

function StatusBadge({ status, labels }: { status: ProjectStatus; labels: Record<ProjectStatus, string> }) {
  return <Badge size="sm" tone={PROJECT_TONE[status]}>{labels[status]}</Badge>;
}

function ProjectCardV12({ c, t, project }: { c: ProjectsController; t: CollabCopy; project: ProjectSummary | MyProject }) {
  const titleId = `v12-project-${project.id}`;
  return (
    <article className="v12-project-card" aria-labelledby={titleId}>
      <div className="v12-project-card__top">
        <span className="v12-project-card__discipline">{taxonomyLabel(project.primary_discipline, c.lang)}</span>
        <StatusBadge status={project.status} labels={c.statusLabels} />
      </div>
      <h3 className="v12-project-card__title" id={titleId}>{project.title}</h3>
      <p className="v12-project-card__brief">{project.description || '—'}</p>
      <div className="v12-project-card__foot">
        <span className="v12-project-card__meta">
          <UserRound aria-hidden="true" />{c.mode === 'mine' ? t.you : personName(project.owner)}
          <span aria-hidden="true">·</span>
          <time dateTime={project.created_at}>{formatDay(project.created_at, c.lang)}</time>
        </span>
        <Button size="sm" variant="secondary" trailingIcon={<ArrowRight />} onClick={() => c.openProject(project.id)} aria-describedby={titleId}>{c.copy.open}</Button>
      </div>
    </article>
  );
}

function DiscoverFilters({ c, t }: { c: ProjectsController; t: CollabCopy }) {
  const statusOptions: Array<{ value: string; label: string }> = [
    { value: '', label: c.copy.all },
    ...(['open', 'in_progress', 'completed'] as const).map(value => ({ value, label: c.statusLabels[value] })),
  ];
  return (
    <form className="v12-collab__filters" aria-label={t.filtersLabel} onSubmit={event => { event.preventDefault(); c.runDiscovery(); }}>
      <Input label={c.copy.search} type="search" leadingIcon={<Search />} placeholder={t.searchPlaceholder} value={c.filters.query} onChange={event => c.setFilters({ ...c.filters, query: event.target.value })} />
      <Select label={c.copy.discipline} value={c.filters.discipline} onChange={event => c.setFilters({ ...c.filters, discipline: event.target.value })} options={[{ value: '', label: c.copy.all }, ...(c.taxonomies?.disciplines ?? []).map(item => ({ value: item.id, label: taxonomyLabel(item, c.lang) }))]} />
      <Select label={c.copy.status} value={c.filters.status} onChange={event => c.setFilters({ ...c.filters, status: event.target.value })} options={statusOptions} />
      <Button type="submit" variant="primary" leadingIcon={<Search />} loading={c.loading}>{c.copy.search}</Button>
    </form>
  );
}

function ProjectForm({ c, t, mode }: { c: ProjectsController; t: CollabCopy; mode: 'create' | 'edit' }) {
  const f = c.form;
  const set = (change: Partial<typeof f>) => c.setForm({ ...f, ...change });
  return (
    <Card className="v12-collab__form">
      <form onSubmit={mode === 'create' ? c.submitCreate : c.submitEdit} aria-labelledby={`v12-project-form-${mode}`}>
        <h2 className="v12-collab__form-title" id={`v12-project-form-${mode}`}>{mode === 'create' ? t.createTitle : t.editTitle}</h2>
        <div className="v12-collab__fields">
          <Input className="v12-collab__wide" label={t.titleLabel} required maxLength={120} value={f.title} onChange={event => set({ title: event.target.value })} hint={t.chars(f.title.length, 120)} />
          <Textarea className="v12-collab__wide" label={t.descriptionLabel} maxLength={5000} rows={5} value={f.description} onChange={event => set({ description: event.target.value })} hint={t.chars(f.description.length, 5000)} />
          <Select label={t.disciplineLabel} value={f.primary_discipline_id} onChange={event => set({ primary_discipline_id: event.target.value })} options={[{ value: '', label: t.none }, ...(c.taxonomies?.disciplines ?? []).map(item => ({ value: item.id, label: taxonomyLabel(item, c.lang) }))]} />
          <Select label={c.copy.status} value={f.status} onChange={event => set({ status: event.target.value as ProjectStatus })} options={(Object.keys(c.statusLabels) as ProjectStatus[]).map(value => ({ value, label: c.statusLabels[value] }))} />
          <Select label={c.copy.visibility} value={f.visibility} onChange={event => set({ visibility: event.target.value as MyProject['visibility'] })} options={[{ value: 'private', label: c.copy.private }, { value: 'authenticated', label: c.copy.authenticated }, { value: 'public', label: c.copy.public }]} />
        </div>
        <div className="v12-collab__form-actions">
          <Button type="submit" variant="primary" loading={c.saving} disabled={c.saving || !f.title.trim()}>{c.copy.save}</Button>
          <Button variant="secondary" onClick={mode === 'create' ? c.cancelCreate : c.cancelEdit}>{c.copy.cancel}</Button>
        </div>
      </form>
    </Card>
  );
}

function ProjectDetailView({ c, t }: { c: ProjectsController; t: CollabCopy }) {
  const project = c.selected!;
  const confirm = useConfirm();
  if (c.editing && c.isOwner) return <ProjectForm c={c} t={t} mode="edit" />;
  const owned = c.isOwner ? project as MyProject : null;
  return (
    <article className="v12-project-detail" aria-labelledby="v12-project-detail-title">
      <Button variant="ghost" size="sm" leadingIcon={<ArrowLeft />} onClick={c.closeProject} className="v12-project-detail__back">{c.copy.back}</Button>
      <header className="v12-project-detail__head">
        <div className="v12-project-detail__identity">
          <p className="v12-project-detail__discipline">{taxonomyLabel(project.primary_discipline, c.lang)}</p>
          <h2 className="v12-project-detail__title" id="v12-project-detail-title">{project.title}</h2>
          <p className="v12-project-detail__meta">
            <span><UserRound aria-hidden="true" />{t.owner}: {owned ? t.you : personName(project.owner)}</span>
            <span><time dateTime={project.created_at}>{t.created} {formatDay(project.created_at, c.lang)}</time></span>
            {owned && <span><LockKeyhole aria-hidden="true" />{t.access}: {c.copy[owned.visibility]}</span>}
          </p>
        </div>
        <div className="v12-project-detail__badges">
          <StatusBadge status={project.status} labels={c.statusLabels} />
          {owned && <Badge size="sm" tone="accent">{t.ownerBadge}</Badge>}
        </div>
      </header>
      {owned && (
        <div className="v12-project-detail__actions">
          <Button variant="secondary" leadingIcon={<Pencil />} onClick={() => c.startEdit(owned)}>{c.copy.edit}</Button>
          <Button variant="ghost" leadingIcon={<Archive />} disabled={c.saving || project.status === 'archived'} onClick={() => confirm({ title: t.confirm.archiveTitle, body: t.confirm.archiveBody(project.title), confirmLabel: t.confirm.archiveAction, dismissLabel: t.confirm.keep, closeLabel: t.confirm.close, icon: <Archive />, onConfirm: c.archive })}>{c.copy.archive}</Button>
        </div>
      )}
      {owned && project.status === 'archived' && <p className="v12-project-detail__archived">{t.archivedNote}</p>}
      <section className="v12-project-detail__brief" aria-labelledby="v12-project-brief">
        <h3 id="v12-project-brief">{c.copy.description}</h3>
        <p>{project.description || '—'}</p>
      </section>
      {c.recruitment}
    </article>
  );
}

/* ========================================================== recruitment */

export function RecruitmentV12({ controller }: { controller: RecruitmentController }) {
  return <ConfirmScope><RecruitmentPage controller={controller} /></ConfirmScope>;
}

function RecruitmentPage({ controller: c }: { controller: RecruitmentController }) {
  const t = COLLAB_COPY[c.lang];
  const confirm = useConfirm();
  return (
    <section className="v12-recruit" aria-labelledby="v12-recruit-title" aria-busy={c.loading || undefined}>
      <header className="v12-recruit__head">
        <div>
          <h3 className="v12-recruit__title" id="v12-recruit-title"><Users aria-hidden="true" />{c.copy.roles}</h3>
          <p className="v12-recruit__hint">{c.copy.rolesHint}{!c.loading && ` · ${t.rolesCount(c.roles.length)}`}</p>
        </div>
        {c.canAddRole && <Button variant="primary" size="sm" leadingIcon={<Plus />} onClick={c.startCreate}>{c.copy.addRole}</Button>}
      </header>
      {c.notice && <Alert tone="success" live>{localizeNotice(c.notice, t)}</Alert>}
      {c.error && <Alert tone="danger" live>{c.error}</Alert>}
      {c.loading
        ? <div className="v12-collab__skeleton v12-collab__skeleton--rows" role="status" aria-label={c.copy.loading}><i /><i /></div>
        : (
          <>
            {(c.creating || c.editingId) && c.owner && <RoleEditorV12 c={c} t={t} />}
            {c.roles.length === 0 && !c.creating
              ? <div className="v12-collab__empty v12-collab__empty--compact"><EmptyState compact icon={<Users />} title={c.copy.noRoles} /></div>
              : <ul className="v12-roles" role="list">{c.roles.map(role => <li key={role.id}><RoleCard c={c} t={t} role={role} /></li>)}</ul>}
            {c.owner && c.invitations.length > 0 && (
              <section className="v12-recruit__sent" aria-labelledby="v12-sent-invites">
                <h4 id="v12-sent-invites">{c.copy.sentInvites}</h4>
                <ul className="v12-requests" role="list">
                  {c.invitations.map(invitation => (
                    <li key={invitation.id} className="v12-request">
                      <span className="v12-request__who">{personName(invitation.invitee)}</span>
                      <RequestBadge status={invitation.status} copy={c.copy} />
                      <span className="v12-request__actions">
                        {invitation.status === 'pending' && <Button size="sm" variant="ghost" disabled={c.saving} onClick={() => confirm({ title: t.confirm.cancelInvitationTitle, body: t.confirm.cancelInvitationBody(personName(invitation.invitee)), confirmLabel: t.confirm.cancelInvitationAction, dismissLabel: t.confirm.keep, closeLabel: t.confirm.close, onConfirm: () => c.cancelInvitation(invitation) })}>{t.confirm.cancelInvitationAction}</Button>}
                        {invitation.status === 'accepted' && invitation.invitee && <Button size="sm" variant="secondary" leadingIcon={<MessageCircle />} disabled={c.saving} onClick={() => c.openConversation(invitation.invitee!.id)}>{c.copy.message}</Button>}
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
    </section>
  );
}

function RequestBadge({ status, copy, expired = false }: { status: keyof typeof REQUEST_TONE; copy: RecruitmentController['copy']; expired?: boolean }) {
  const key = expired ? 'expired' : status;
  return <Badge size="sm" tone={REQUEST_TONE[key]}>{copy[key]}</Badge>;
}

function RoleCard({ c, t, role }: { c: RecruitmentController; t: CollabCopy; role: ProjectRole }) {
  const confirm = useConfirm();
  const applications = c.applicationsForRole(role.id);
  const myApplication = c.owner ? undefined : applications[0];
  const titleId = `v12-role-${role.id}`;
  const required = role.skills.filter(skill => skill.requirement === 'required');
  const optional = role.skills.filter(skill => skill.requirement === 'optional');
  return (
    <article className="v12-role" aria-labelledby={titleId}>
      <header className="v12-role__head">
        <div>
          <h4 className="v12-role__title" id={titleId}>{role.title}</h4>
          <p className="v12-role__discipline">{taxonomyLabel(role.discipline, c.lang)}</p>
        </div>
        <Badge size="sm" tone={ROLE_TONE[role.status]}>{c.copy[role.status]}</Badge>
      </header>
      <p className="v12-role__description">{role.description || '—'}</p>
      <ProgressBar value={role.positions_filled} max={Math.max(1, role.positions_total)} size="sm" tone="success" label={c.copy.positions} valueText={`${t.positions(role.positions_filled, role.positions_total)} ${c.copy.progress}`} />
      {role.skills.length > 0
        ? (
          <div className="v12-role__skills">
            {required.length > 0 && <p><span className="v12-role__skills-label">{c.copy.required}</span>{required.map(({ skill }) => <span key={skill.id} className="v12-skill v12-skill--required">{taxonomyLabel(skill, c.lang)}</span>)}</p>}
            {optional.length > 0 && <p><span className="v12-role__skills-label">{c.copy.optional}</span>{optional.map(({ skill }) => <span key={skill.id} className="v12-skill">{taxonomyLabel(skill, c.lang)}</span>)}</p>}
          </div>
        )
        : <p className="v12-role__none">{t.skillsNone}</p>}

      {c.owner
        ? (
          <div className="v12-role__owner">
            <div className="v12-role__buttons">
              <Button size="sm" variant="secondary" leadingIcon={<Pencil />} onClick={() => c.editRole(role)} aria-describedby={titleId}>{c.copy.edit}</Button>
              <Button size="sm" variant="ghost" disabled={c.saving || role.status === 'closed'} onClick={() => confirm({ title: t.confirm.closeRoleTitle, body: t.confirm.closeRoleBody(role.title), confirmLabel: t.confirm.closeRoleAction, dismissLabel: t.confirm.keep, closeLabel: t.confirm.close, onConfirm: () => c.closeRole(role) })} aria-describedby={titleId}>{c.copy.close}</Button>
            </div>
            {role.status === 'open' && (
              <fieldset className="v12-role__invite">
                <legend>{t.inviteLabel}</legend>
                {c.candidates.length === 0 && <p className="v12-role__none">{t.noCandidates}</p>}
                <Select label={c.copy.selectProfile} hideLabel value={c.inviteeFor(role.id)} onChange={event => c.setInvitee(role.id, event.target.value)} options={[{ value: '', label: c.copy.selectProfile }, ...c.candidates.map(profile => ({ value: profile.id, label: personName(profile) }))]} aria-label={`${c.copy.invite}: ${role.title}`} />
                <Input label={c.copy.inviteNote} hideLabel maxLength={1000} placeholder={c.copy.inviteNote} value={c.noteFor(`invite-${role.id}`)} onChange={event => c.setNote(`invite-${role.id}`, event.target.value)} aria-label={`${c.copy.inviteNote}: ${role.title}`} />
                <Button variant="primary" leadingIcon={<UserPlus />} disabled={c.saving || !c.inviteeFor(role.id)} onClick={() => c.invite(role)}>{c.copy.invite}</Button>
              </fieldset>
            )}
            {applications.length > 0 && (
              <section className="v12-role__applications" aria-label={`${t.applications}: ${role.title}`}>
                <h5>{t.applications}</h5>
                <ul className="v12-requests" role="list">
                  {applications.map(application => <ApplicationRow key={application.id} c={c} application={application} />)}
                </ul>
              </section>
            )}
          </div>
        )
        : (
          <div className="v12-role__member">
            {myApplication
              ? (
                <p className="v12-role__mine">
                  <span>{c.copy.application}:</span> <RequestBadge status={myApplication.status} copy={c.copy} />
                  {myApplication.status === 'accepted' && c.project.owner && <Button size="sm" variant="secondary" leadingIcon={<MessageCircle />} disabled={c.saving} onClick={() => c.openConversation(c.project.owner!.id)}>{c.copy.messageOwner}</Button>}
                </p>
              )
              : role.status === 'open' && c.project.status === 'open'
                ? (
                  <div className="v12-role__apply">
                    <Input label={c.copy.applicationNote} maxLength={1000} hint={t.applyHint} value={c.noteFor(role.id)} onChange={event => c.setNote(role.id, event.target.value)} aria-label={`${c.copy.applicationNote}: ${role.title}`} />
                    <Button variant="primary" leadingIcon={<Send />} disabled={c.saving} onClick={() => c.apply(role)} aria-describedby={titleId}>{c.copy.apply}</Button>
                  </div>
                )
                : <p className="v12-role__none">{c.copy.status}: {c.copy[role.status]}</p>}
          </div>
        )}
    </article>
  );
}

function ApplicationRow({ c, application }: { c: RecruitmentController; application: ProjectApplication }) {
  const t = COLLAB_COPY[c.lang];
  const confirm = useConfirm();
  return (
    <li className="v12-request v12-request--stack">
      <div className="v12-request__line">
        <span className="v12-request__who">{personName(application.applicant)}</span>
        <RequestBadge status={application.status} copy={c.copy} />
      </div>
      <p className="v12-request__note">{application.note || c.copy.noNote}</p>
      <span className="v12-request__actions">
        {application.status === 'pending' && (
          <>
            <Button size="sm" variant="primary" leadingIcon={<Check />} disabled={c.saving} onClick={() => c.acceptApplication(application)}>{c.copy.accept}</Button>
            <Button size="sm" variant="secondary" leadingIcon={<X />} disabled={c.saving} onClick={() => confirm({ title: t.confirm.rejectApplicationTitle, body: t.confirm.rejectApplicationBody(personName(application.applicant)), confirmLabel: t.confirm.rejectApplicationAction, dismissLabel: t.confirm.keep, closeLabel: t.confirm.close, icon: <X />, onConfirm: () => c.rejectApplication(application) })}>{c.copy.reject}</Button>
          </>
        )}
        {application.status === 'accepted' && application.applicant && <Button size="sm" variant="secondary" leadingIcon={<MessageCircle />} disabled={c.saving} onClick={() => c.openConversation(application.applicant!.id)}>{c.copy.message}</Button>}
      </span>
    </li>
  );
}

function RoleEditorV12({ c, t }: { c: RecruitmentController; t: CollabCopy }) {
  const f = c.form;
  const set = (change: Partial<typeof f>) => c.setForm({ ...f, ...change });
  const toggle = (skillId: string) => {
    const exists = f.skills.some(({ skill_id }) => skill_id === skillId);
    set({ skills: exists ? f.skills.filter(({ skill_id }) => skill_id !== skillId) : [...f.skills, { skill_id: skillId, requirement: 'required', weight: 1 }] });
  };
  const update = (skillId: string, next: Partial<(typeof f.skills)[number]>) => set({ skills: f.skills.map(skill => skill.skill_id === skillId ? { ...skill, ...next } : skill) });
  return (
    <Card className="v12-role-editor">
      <form onSubmit={event => { event.preventDefault(); c.saveRole(); }} aria-labelledby="v12-role-editor-title">
        <h4 className="v12-collab__form-title" id="v12-role-editor-title">{t.roleEditor}</h4>
        <div className="v12-collab__fields">
          <Input className="v12-collab__wide" label={c.copy.roleTitle} maxLength={120} value={f.title} onChange={event => set({ title: event.target.value })} hint={t.chars(f.title.length, 120)} />
          <Textarea className="v12-collab__wide" label={c.copy.description} maxLength={2000} rows={3} value={f.description} onChange={event => set({ description: event.target.value })} />
          <Select label={c.copy.discipline} value={f.discipline_id} onChange={event => set({ discipline_id: event.target.value })} options={[{ value: '', label: t.none }, ...c.taxonomies.disciplines.map(item => ({ value: item.id, label: taxonomyLabel(item, c.lang) }))]} />
          <Input label={c.copy.positions} type="number" min={1} max={20} value={String(f.positions_total)} onChange={event => set({ positions_total: Number(event.target.value) })} />
          <Select label={c.copy.status} value={f.status} onChange={event => set({ status: event.target.value as 'open' | 'closed' })} options={[{ value: 'open', label: c.copy.open }, { value: 'filled', label: c.copy.filled, disabled: true }, { value: 'closed', label: c.copy.closed }]} />
        </div>
        <fieldset className="v12-role-editor__skills">
          <legend>{c.copy.skills}</legend>
          <ul role="list">
            {c.taxonomies.skills.map(skill => {
              const selected = f.skills.find(({ skill_id }) => skill_id === skill.id);
              const name = taxonomyLabel(skill, c.lang);
              return (
                <li key={skill.id} className={cx('v12-skill-row', selected && 'v12-skill-row--on')}>
                  <label className="v12-skill-row__check">
                    <input type="checkbox" checked={Boolean(selected)} onChange={() => toggle(skill.id)} />
                    <span>{name}</span>
                  </label>
                  <select aria-label={`${t.skillUse(name)}: ${t.requirement}`} disabled={!selected} value={selected?.requirement ?? 'required'} onChange={event => update(skill.id, { requirement: event.target.value as 'required' | 'optional' })} className="v12-skill-row__select">
                    <option value="required">{c.copy.required}</option><option value="optional">{c.copy.optional}</option>
                  </select>
                  <input aria-label={`${t.skillUse(name)}: ${t.weight}`} disabled={!selected} type="number" min={1} max={100} value={selected?.weight ?? 1} onChange={event => update(skill.id, { weight: Number(event.target.value) })} className="v12-skill-row__weight" />
                </li>
              );
            })}
          </ul>
        </fieldset>
        <div className="v12-collab__form-actions">
          <Button type="submit" variant="primary" loading={c.saving} disabled={c.saving || !f.title.trim()}>{c.copy.saveRole}</Button>
          <Button variant="secondary" onClick={c.cancelEditor}>{c.copy.cancel}</Button>
        </div>
      </form>
    </Card>
  );
}

/* ============================================================= requests */

export function RequestsV12({ controller }: { controller: RequestsController }) {
  return <ConfirmScope><RequestsPage controller={controller} /></ConfirmScope>;
}

function RequestsPage({ controller: c }: { controller: RequestsController }) {
  const t = COLLAB_COPY[c.lang];
  if (c.loading) return <div className="v12-collab__skeleton v12-collab__skeleton--rows" role="status" aria-label={c.copy.loading}><i /><i /><i /></div>;
  return (
    <section className="v12-my-requests" aria-labelledby="v12-requests-title">
      <h2 className="v12-visually-hidden" id="v12-requests-title">{c.copy.requests}</h2>
      {c.notice && <Alert tone="success" live>{localizeNotice(c.notice, t)}</Alert>}
      {c.error && <Alert tone="danger" live>{c.error}</Alert>}
      <div className="v12-my-requests__grid">
        <Card className="v12-my-requests__group">
          <h3 className="v12-my-requests__title" id="v12-my-applications">{c.copy.myApplications}<span className="v12-numeric">{c.applications.length}</span></h3>
          {c.applications.length === 0
            ? <EmptyState compact icon={<Send />} title={c.copy.noApplications} />
            : (
              <ul className="v12-requests" role="list" aria-labelledby="v12-my-applications">
                {c.applications.map(application => <MyApplicationRow key={application.id} c={c} application={application} />)}
              </ul>
            )}
        </Card>
        <Card className="v12-my-requests__group">
          <h3 className="v12-my-requests__title" id="v12-my-invitations">{c.copy.myInvitations}<span className="v12-numeric">{c.invitations.length}</span></h3>
          {c.invitations.length === 0
            ? <EmptyState compact icon={<Inbox />} title={c.copy.noInvitations} />
            : (
              <ul className="v12-requests" role="list" aria-labelledby="v12-my-invitations">
                {c.invitations.map(invitation => <MyInvitationRow key={invitation.id} c={c} invitation={invitation} />)}
              </ul>
            )}
        </Card>
      </div>
    </section>
  );
}

function MyApplicationRow({ c, application }: { c: RequestsController; application: ProjectApplication }) {
  const t = COLLAB_COPY[c.lang];
  const confirm = useConfirm();
  const busy = c.busyId === application.id;
  return (
    <li className="v12-request v12-request--stack">
      <div className="v12-request__line">
        <span className="v12-request__what"><strong>{application.role?.project?.title ?? 'Project'}</strong><span>{application.role?.title ?? 'Role'}</span></span>
        <RequestBadge status={application.status} copy={c.copy} />
      </div>
      <span className="v12-request__actions">
        {application.status === 'pending' && <Button size="sm" variant="ghost" loading={busy} disabled={c.busyId !== null} onClick={() => confirm({ title: t.confirm.withdrawTitle, body: t.confirm.withdrawBody(application.role?.project?.title ?? '—'), confirmLabel: t.confirm.withdrawAction, dismissLabel: t.confirm.keep, closeLabel: t.confirm.close, onConfirm: () => c.withdraw(application) })}>{c.copy.withdraw}</Button>}
        {application.status === 'accepted' && application.role?.project && <Button size="sm" variant="secondary" leadingIcon={<MessageCircle />} onClick={() => c.openConversation(application.role!.project!.owner_id, application.project_id)}>{c.copy.messageOwner}</Button>}
      </span>
    </li>
  );
}

function MyInvitationRow({ c, invitation }: { c: RequestsController; invitation: ProjectInvitation }) {
  const t = COLLAB_COPY[c.lang];
  // Same rule as the legacy panel: a pending invitation past expires_at is shown as expired and cannot be accepted.
  const expired = invitation.status === 'pending' && Date.parse(invitation.expires_at) <= Date.now();
  const confirm = useConfirm();
  const busy = c.busyId === invitation.id;
  return (
    <li className="v12-request v12-request--stack">
      <div className="v12-request__line">
        <span className="v12-request__what"><strong>{invitation.role?.project?.title ?? 'Project'}</strong><span>{invitation.role?.title ?? 'Role'}</span></span>
        <RequestBadge status={invitation.status} copy={c.copy} expired={expired} />
      </div>
      {invitation.status === 'pending' && !expired && <p className="v12-request__note">{t.invitationFor} · {t.expiresOn(formatDay(invitation.expires_at, c.lang))}</p>}
      {invitation.note && <p className="v12-request__note">{invitation.note}</p>}
      <span className="v12-request__actions">
        {invitation.status === 'pending' && (
          <>
            {!expired && <Button size="sm" variant="primary" leadingIcon={<Check />} loading={busy} disabled={c.busyId !== null} onClick={() => c.acceptInvitation(invitation)}>{c.copy.accept}</Button>}
            <Button size="sm" variant="secondary" leadingIcon={<X />} disabled={c.busyId !== null} onClick={() => confirm({ title: t.confirm.declineTitle, body: t.confirm.declineBody(invitation.role?.project?.title ?? '—'), confirmLabel: t.confirm.declineAction, dismissLabel: t.confirm.keep, closeLabel: t.confirm.close, icon: <X />, onConfirm: () => c.rejectInvitation(invitation) })}>{c.copy.reject}</Button>
          </>
        )}
        {invitation.status === 'accepted' && invitation.inviter && <Button size="sm" variant="secondary" leadingIcon={<MessageCircle />} onClick={() => c.openConversation(invitation.inviter!.id, invitation.project_id)}>{c.copy.message}</Button>}
      </span>
    </li>
  );
}
