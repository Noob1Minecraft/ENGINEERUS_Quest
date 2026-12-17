import React from 'react';
import { ArrowRight, Bot, BriefcaseBusiness, Check, CheckCircle2, LockKeyhole, RefreshCw, Send, UserPlus, UsersRound } from 'lucide-react';
import type { EngiMatchChromeProps } from '../../../components/applicationChrome';
import type { EngiMatchController } from '../../../components/collabController';
import type { EngiMatchProject, EngiMatchScore, EngiMatchTeammate } from '../../../types';
import { Alert, Badge, Button, Card, EmptyState, PageHeader, ProgressBar, SegmentedControl, Select } from '../ui';
import { COLLAB_COPY, type CollabCopy } from './collabCopy';
import { taxonomyLabel } from './ProjectsV12';

/**
 * V12 standalone EngiMatch. It stays its own destination (tab "engimatch"); the AI Tutor's fifth
 * module (engi_match) is a separate entry point and is not merged here. The only link between them
 * is navigation through App's existing handler.
 */
// No deep link into the Tutor's EngiMatch module here: opening the Tutor restores the last
// conversation's module (existing AIAssistantTab behaviour), so such a link would land elsewhere.
export function EngiMatchV12({ controller: c }: EngiMatchChromeProps) {
  const t = COLLAB_COPY[c.lang];
  if (!c.authenticated) {
    return (
      <div className="v12-root v12-page v12-collab v12-match">
        <PageHeader title={c.copy.title} description={c.copy.subtitle} />
        <div className="v12-collab__guest">
          <EmptyState icon={<LockKeyhole />} title={c.copy.signIn} actions={<Button variant="primary" onClick={c.requireAuth}>{c.copy.signInAction}</Button>} />
        </div>
      </div>
    );
  }
  const rows: Array<EngiMatchTeammate | EngiMatchProject> = c.mode === 'teammate' ? c.teammates : c.projectMatches;
  const retry = c.mode === 'project' ? c.reloadProjects : c.roleId ? c.findTeammates : undefined;
  return (
    <div className="v12-root v12-page v12-collab v12-match">
      <PageHeader
        eyebrow={c.copy.workshop}
        title={c.copy.title}
        description={c.copy.subtitle}
        meta={<Badge size="sm" tone="ai" icon={<CheckCircle2 />}>engi-match-v1</Badge>}
      />
      <SegmentedControl
        label={t.matchModes}
        value={c.mode}
        onValueChange={value => c.setMode(value as EngiMatchController['mode'])}
        options={[{ value: 'teammate', label: c.copy.teammate, icon: <UsersRound /> }, { value: 'project', label: c.copy.project, icon: <BriefcaseBusiness /> }]}
      />

      {c.mode === 'teammate' && (
        <Card className="v12-match__steps">
          <form onSubmit={event => { event.preventDefault(); if (c.roleId) c.findTeammates(); }} className="v12-match__controls">
            <Select
              label={<><span className="v12-match__step">1</span>{t.step1}</>}
              value={c.projectId}
              onChange={event => c.setProjectId(event.target.value)}
              options={[{ value: '', label: c.copy.selectProject }, ...c.projects.map(project => ({ value: project.id, label: project.title }))]}
              hint={c.projects.length === 0 ? t.noOpenProjects : undefined}
            />
            <Select
              label={<><span className="v12-match__step">2</span>{t.step2}</>}
              value={c.roleId}
              disabled={!c.projectId}
              onChange={event => c.setRoleId(event.target.value)}
              options={[{ value: '', label: c.copy.selectRole }, ...c.roles.map(role => ({ value: role.id, label: role.title }))]}
              hint={c.projectId && c.roles.length === 0 ? t.noOpenRoles : undefined}
            />
            <Button type="submit" variant="primary" trailingIcon={<ArrowRight />} disabled={!c.roleId || c.loading} loading={c.loading}>{c.copy.teammate}</Button>
          </form>
          <p className="v12-match__hint">{t.stepsHint}</p>
        </Card>
      )}

      {c.error && <Alert tone="danger" live action={retry ? <Button size="sm" variant="secondary" leadingIcon={<RefreshCw />} onClick={retry}>{t.retry}</Button> : undefined}>{c.error}</Alert>}

      {c.loading
        ? <div className="v12-collab__skeleton v12-collab__skeleton--rows" role="status" aria-label={c.copy.loading}><i /><i /><i /></div>
        : rows.length === 0
          ? (
            <div className="v12-collab__empty">
              <EmptyState
                icon={c.mode === 'teammate' ? <UsersRound /> : <BriefcaseBusiness />}
                title={c.mode === 'teammate' && !c.searched ? c.copy.beforeSearch : c.mode === 'teammate' ? c.copy.noTeammates : c.copy.noProjects}
                description={c.copy.method}
              />
            </div>
          )
          : (
            <>
              <p className="v12-match__count" role="status">{t.resultsCount(rows.length)}</p>
              <ul className="v12-matches" role="list">
                {c.mode === 'teammate'
                  ? c.teammates.map(match => <li key={match.profile.id}><TeammateCard c={c} t={t} match={match} /></li>)
                  : c.projectMatches.map(match => <li key={match.role.id}><ProjectMatchCard c={c} t={t} match={match} /></li>)}
              </ul>
            </>
          )}

      <p className="v12-match__method">{c.copy.method} <span className="v12-match__version">engi-match-v1</span></p>
      <p className="v12-match__tutor-note"><Bot aria-hidden="true" />{t.tutorNote}</p>
    </div>
  );
}

function Evidence({ match, c, t, id }: { match: EngiMatchScore; c: EngiMatchController; t: CollabCopy; id: string }) {
  const shared = [
    match.shared_tools.length ? `${t.tools}: ${match.shared_tools.join(', ')}` : null,
    match.shared_interests.length ? `${t.interests}: ${match.shared_interests.join(', ')}` : null,
    match.shared_languages.length ? `${t.languages}: ${match.shared_languages.join(', ')}` : null,
  ].filter(Boolean);
  return (
    <div className="v12-match-card__evidence" id={id}>
      <div className="v12-match-card__score">
        <ProgressBar value={Math.round(match.score)} max={100} size="sm" tone="ai" label={t.score} valueText={`${Math.round(match.score)} / 100`} />
      </div>
      {match.reasons.length > 0 && (
        <div>
          <p className="v12-match-card__label"><CheckCircle2 aria-hidden="true" />{c.copy.reasons}</p>
          <ul className="v12-match-card__reasons">{match.reasons.map(reason => <li key={reason}>{reason}</li>)}</ul>
        </div>
      )}
      <div className="v12-match-card__chips">
        {match.discipline_match && <span className="v12-skill v12-skill--match"><Check aria-hidden="true" />{t.disciplineMatch}</span>}
        {match.matched_required_skills.map(skill => <span key={`r-${skill}`} className="v12-skill v12-skill--match" title={t.matchedRequired}><Check aria-hidden="true" />{skill}</span>)}
        {match.matched_optional_skills.map(skill => <span key={`o-${skill}`} className="v12-skill" title={t.matchedOptional}>{skill}</span>)}
      </div>
      {match.missing_required_skills.length > 0 && <p className="v12-match-card__missing"><span>{c.copy.missing}:</span> {match.missing_required_skills.join(', ')}</p>}
      {shared.length > 0 && <p className="v12-match-card__shared"><span>{t.shared}:</span> {shared.join(' · ')}</p>}
    </div>
  );
}

function TeammateCard({ c, t, match }: { c: EngiMatchController; t: CollabCopy; match: EngiMatchTeammate }) {
  const id = match.profile.id;
  const name = match.profile.display_name || match.profile.username || 'Engineer';
  const done = c.acted.has(id);
  return (
    <article className="v12-match-card" aria-labelledby={`v12-match-${id}`}>
      <header className="v12-match-card__head">
        <span className="v12-match-card__avatar" aria-hidden="true">{name.slice(0, 1).toUpperCase()}</span>
        <div>
          <h2 className="v12-match-card__title" id={`v12-match-${id}`}>{name}</h2>
          <p className="v12-match-card__sub">{taxonomyLabel(match.profile.primary_discipline, c.lang)}{match.profile.university_name ? ` · ${match.profile.university_name}` : ''}</p>
        </div>
      </header>
      <Evidence match={match} c={c} t={t} id={`v12-match-${id}-evidence`} />
      <div className="v12-match-card__action">
        <Button variant={done ? 'secondary' : 'primary'} leadingIcon={done ? <Check /> : <UserPlus />} disabled={done || c.acting.has(id)} loading={c.acting.has(id)} onClick={() => c.invite(match)} aria-describedby={`v12-match-${id}`}>
          {done ? t.invited : c.copy.invite}
        </Button>
      </div>
    </article>
  );
}

function ProjectMatchCard({ c, t, match }: { c: EngiMatchController; t: CollabCopy; match: EngiMatchProject }) {
  const id = match.role.id;
  const done = c.acted.has(id);
  return (
    <article className="v12-match-card" aria-labelledby={`v12-match-${id}`}>
      <header className="v12-match-card__head">
        <span className="v12-match-card__avatar v12-match-card__avatar--project" aria-hidden="true"><BriefcaseBusiness /></span>
        <div>
          <h2 className="v12-match-card__title" id={`v12-match-${id}`}>{match.project.title}</h2>
          <p className="v12-match-card__sub">{match.role.title} · {taxonomyLabel(match.role.discipline ?? match.project.primary_discipline, c.lang)}</p>
        </div>
      </header>
      <Evidence match={match} c={c} t={t} id={`v12-match-${id}-evidence`} />
      <div className="v12-match-card__action">
        <Button variant={done ? 'secondary' : 'primary'} leadingIcon={done ? <Check /> : <Send />} disabled={done || c.acting.has(id)} loading={c.acting.has(id)} onClick={() => c.apply(match)} aria-describedby={`v12-match-${id}`}>
          {done ? t.applied : c.copy.apply}
        </Button>
      </div>
    </article>
  );
}
