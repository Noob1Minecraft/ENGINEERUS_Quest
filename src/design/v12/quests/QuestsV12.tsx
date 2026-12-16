import React, { useState } from 'react';
import { ArrowRight, Award, Bot, Check, CheckCircle2, Flag, Flame, Gift, Lightbulb, Lock, Sparkles, Trophy, Zap } from 'lucide-react';
import type { QuestsChromeProps } from '../../../components/applicationChrome';
import type { GamificationState, LocalizedText } from '../../../gamification/gamificationApi';
import type { Language } from '../../../types';
import {
  Alert, Badge, Button, Card, EmptyState, ErrorState, PageHeader, Panel, ProgressBar, SegmentedControl, Skeleton,
  SkeletonList, StatTile, StepProgress,
} from '../ui';
import { FACT_DESTINATION } from '../dashboard/dashboardModel';
import { filterQuests, questsPageState, type QuestFilter, type QuestView } from './questModel';
import { QUESTS_COPY, type QuestsCopy } from './questsCopy';

const text = (value: LocalizedText, lang: Language) => value[lang] || value.ru || value.en || '';

type ClaimState = { id: string; phase: 'pending' | 'settled' } | null;

/** V12 Quests page. Presentation only: data and handlers come from App via the Quests slot. */
export function QuestsV12(props: QuestsChromeProps) {
  const { lang, authenticated, user, onNavigate, onRequireAuth, onCompleteQuest } = props;
  const c = QUESTS_COPY[lang];
  const [filter, setFilter] = useState<QuestFilter>('all');
  const [claim, setClaim] = useState<ClaimState>(null);
  const account = props.account && props.account.profile.id === user.id ? props.account : null;
  const state = questsPageState({ ...props, accountReady: Boolean(account) });
  const gamification = authenticated && props.gamificationStatus === 'ready' ? props.gamification : null;

  const runClaim = async (id: string) => {
    setClaim({ id, phase: 'pending' });
    try { await onCompleteQuest(id); } finally { setClaim({ id, phase: 'settled' }); }
  };
  // App updates the user's completed quests before the promise resolves; a settled claim that
  // is still not completed means the server did not accept it.
  const claimResult = claim?.phase === 'settled' ? (user.completed_quests.includes(claim.id) ? 'success' : 'error') : null;

  return (
    <div className="v12-root v12-page v12-quests">
      <PageHeader
        title={c.title}
        description={c.subtitle}
        meta={state.kind === 'ready' && authenticated ? <Badge tone="success" icon={<CheckCircle2 />}>{c.completedOf(state.completed, state.total)}</Badge> : undefined}
      />

      <p className="v12-visually-hidden" role="status" aria-live="polite">
        {claim?.phase === 'pending' ? c.claiming : claimResult === 'success' ? c.claimed : claimResult === 'error' ? c.claimError : ''}
      </p>

      {!authenticated && !props.authLoading && (
        <Card padding="lg" tone="accent" className="v12-quests__guest">
          <div>
            <h2 className="v12-page__h2">{c.guestTitle}</h2>
            <p className="v12-page__muted">{c.guestBody}</p>
          </div>
          <div className="v12-page__actions">
            <Button variant="primary" onClick={onRequireAuth}>{c.signIn}</Button>
            <Button variant="ghost" leadingIcon={<Bot />} onClick={() => onNavigate('ai', 'tutor')}>{c.actions.openTutor}</Button>
          </div>
        </Card>
      )}

      {authenticated && (account || props.accountLoading) && <Summary {...props} c={c} gamification={gamification} total={state.kind === 'ready' ? state.total : undefined} completed={state.kind === 'ready' ? state.completed : undefined} />}

      <div className="v12-page__grid">
        <section className="v12-page__main" aria-labelledby="v12-quests-catalogue">
          <div className="v12-page__section-head">
            <div>
              <h2 id="v12-quests-catalogue" className="v12-page__h2">{c.catalogue}</h2>
              <p className="v12-page__muted">{c.catalogueHint}</p>
            </div>
            {state.kind === 'ready' && authenticated && (
              <SegmentedControl
                size="sm"
                label={c.filterLabel}
                value={filter}
                onValueChange={value => setFilter(value as QuestFilter)}
                options={(['all', 'open', 'completed'] as const).map(value => ({
                  value,
                  label: `${c.filters[value]} · ${filterQuests(state.views, value).length}`,
                }))}
              />
            )}
          </div>
          <Catalogue state={state} filter={filter} c={c} {...props} claim={claim} claimResult={claimResult} onClaim={runClaim} />
        </section>

        <aside className="v12-page__rail" aria-label={c.recurring}>
          <Recurring {...props} c={c} gamification={gamification} />
          {gamification && gamification.quest_chains.length > 0 && <Chains gamification={gamification} c={c} lang={lang} onNavigate={onNavigate} />}
        </aside>
      </div>

      {gamification && <Achievements gamification={gamification} c={c} lang={lang} />}
    </div>
  );
}

/* ----------------------------------------------------------------- summary */
function Summary({ c, user, gamification, gamificationStatus, total, completed, accountLoading }: QuestsChromeProps & { c: QuestsCopy; gamification: GamificationState | null; total?: number; completed?: number }) {
  if (accountLoading) {
    return <div className="v12-quests__stats" aria-busy="true">{[0, 1, 2, 3].map(i => <Skeleton key={i} height={104} radius="md" />)}</div>;
  }
  const p = gamification?.progression;
  const xp = p?.total_xp ?? user.xp;
  const level = p?.level ?? user.level;
  return (
    <div className="v12-quests__stats">
      <StatTile label={c.totalXp} value={xp.toLocaleString()} unit="XP" tone="reward" icon={<Zap />}>
        {p && <ProgressBar tone="reward" size="sm" label={c.toLevel(level + 1)} valueText={`${p.xp_into_level} / ${p.xp_needed_for_next_level} XP`} value={p.xp_into_level} max={Math.max(p.xp_needed_for_next_level, 1)} />}
      </StatTile>
      <StatTile label={c.level} value={level} tone="accent" icon={<Trophy />} />
      <StatTile label={c.streak} value={gamification?.streak.current ?? user.streak} unit={c.days} tone="reward" icon={<Flame />} />
      <StatTile label={c.questsDone} value={completed ?? user.completed_quests.length} unit={total !== undefined ? `/ ${total}` : undefined} tone="success" icon={<Check />} footnote={gamificationStatus === 'error' ? c.gamificationError : undefined} />
    </div>
  );
}

/* --------------------------------------------------------------- catalogue */
function Catalogue({ state, filter, c, claim, claimResult, onClaim, ...props }: QuestsChromeProps & {
  state: ReturnType<typeof questsPageState>; filter: QuestFilter; c: QuestsCopy; claim: ClaimState; claimResult: 'success' | 'error' | null; onClaim: (id: string) => void;
}) {
  if (state.kind === 'loading') return <Card padding="none"><SkeletonList rows={4} label={c.loading} /></Card>;
  if (state.kind === 'error') return <ErrorState title={c.catalogueError} description={c.catalogueErrorBody} action={<Button size="sm" variant="secondary" leadingIcon={<Bot />} onClick={() => props.onNavigate('ai', 'tutor')}>{c.actions.openTutor}</Button>} />;
  if (state.kind === 'empty') return <Card padding="none"><EmptyState icon={<Flag />} title={c.emptyCatalogue} description={c.emptyCatalogueBody} /></Card>;
  const views = filterQuests(state.views, filter);
  if (!views.length) {
    return <Card padding="none"><EmptyState compact icon={filter === 'completed' ? <Flag /> : <Trophy />} title={filter === 'completed' ? c.emptyCompleted : c.emptyOpen} /></Card>;
  }
  return (
    <ul className="v12-quest-list" role="list">
      {views.map(view => (
        <li key={view.id}>
          <QuestRow view={view} c={c} {...props} pending={claim?.id === view.id && claim.phase === 'pending'} failed={claim?.id === view.id && claimResult === 'error'} onClaim={onClaim} />
        </li>
      ))}
    </ul>
  );
}

const STATUS_TONE = { completed: 'success', claimable: 'reward', active: 'accent', available: 'neutral', signin: 'neutral' } as const;
const STATUS_ICON = { completed: CheckCircle2, claimable: Gift, active: Sparkles, available: Flag, signin: Lock } as const;

function QuestRow({ view, c, user, authenticated, pending, failed, onClaim, onNavigate, onRequireAuth }: QuestsChromeProps & { view: QuestView; c: QuestsCopy; pending: boolean; failed: boolean; onClaim: (id: string) => void }) {
  const Icon = STATUS_ICON[view.status];
  // Numeric hints use account numbers; guests have none, so they only get the number-free hints.
  const numeric = ['module_explorer', 'xp_hunter', 'streak_master'].includes(view.id);
  const hint = view.status === 'completed' || (!authenticated && numeric) ? null
    : view.id === 'first_contact' ? c.hints.first_contact
    : view.id === 'material_scout' ? c.hints.material_scout
    : view.id === 'module_explorer' ? c.hints.module_explorer((user.modules_used ?? []).length)
    : view.id === 'xp_hunter' ? (view.action.kind === 'claim' ? null : c.hints.xp_hunter(user.xp))
    : view.id === 'streak_master' ? (view.action.kind === 'claim' ? null : c.hints.streak_master(user.streak))
    : c.hints.other;
  const navigateLabel = (c.actions as Record<string, unknown>)[view.id];

  let action: React.ReactNode = null;
  if (view.action.kind === 'navigate') {
    const { tab, module } = view.action;
    action = <Button variant={view.status === 'signin' ? 'ghost' : 'secondary'} size="sm" trailingIcon={<ArrowRight />} onClick={() => onNavigate(tab, module)}>{typeof navigateLabel === 'string' ? navigateLabel : c.actions.openTutor}</Button>;
  } else if (view.action.kind === 'claim') {
    action = authenticated
      ? <Button variant="primary" size="sm" leadingIcon={<Gift />} loading={pending} onClick={() => onClaim(view.id)}>{pending ? c.claiming : c.actions.claim(view.xp)}</Button>
      : <Button variant="secondary" size="sm" leadingIcon={<Lock />} onClick={onRequireAuth}>{c.actions.signIn}</Button>;
  }

  return (
    <article className={`v12-quest-row v12-quest-row--${view.status}`} aria-labelledby={`v12-quest-${view.id}`}>
      <span className="v12-quest-row__marker" aria-hidden="true"><Icon /></span>
      <div className="v12-quest-row__body">
        <div className="v12-quest-row__head">
          <h3 id={`v12-quest-${view.id}`} className="v12-quest-row__title">{view.title}</h3>
          <Badge size="sm" tone={STATUS_TONE[view.status]}>{c.status[view.status]}</Badge>
        </div>
        <p className="v12-quest-row__description">{view.description}</p>
        {view.progress && (
          <ProgressBar
            size="sm"
            tone="reward"
            label={c.progressLabel}
            value={view.progress.current}
            max={view.progress.target}
            valueText={`${view.progress.current} / ${view.progress.target} ${c.units[view.progress.unit]}`}
          />
        )}
        {hint && <p className="v12-quest-row__hint"><Lightbulb aria-hidden="true" />{hint}</p>}
        {failed && <Alert tone="danger" live>{c.claimError}</Alert>}
      </div>
      <div className="v12-quest-row__side">
        <p className="v12-quest-row__reward">
          <span className="v12-quest-row__xp v12-numeric"><Zap aria-hidden="true" />+{view.xp} XP</span>
          {view.rewardLabel && <span className="v12-quest-row__badge"><Award aria-hidden="true" /><span className="v12-visually-hidden">{c.reward}: </span>{view.rewardLabel}</span>}
        </p>
        {action}
      </div>
    </article>
  );
}

/* ---------------------------------------------------------- daily / weekly */
function Recurring({ c, lang, authenticated, gamificationStatus, gamification }: QuestsChromeProps & { c: QuestsCopy; gamification: GamificationState | null }) {
  let body: React.ReactNode;
  if (!authenticated) body = <p className="v12-page__muted v12-page__pad">{c.signInForProgress}</p>;
  else if (gamificationStatus === 'error') body = <div className="v12-page__pad"><Alert tone="warning">{c.gamificationError}</Alert></div>;
  else if (!gamification) body = <SkeletonList rows={2} label={c.loading} />;
  else {
    const items = [...gamification.daily_quests.map(q => ({ q, cycle: c.daily })), ...gamification.weekly_quests.map(q => ({ q, cycle: c.weekly }))];
    body = items.length === 0
      ? <EmptyState compact title={c.gamificationEmpty} />
      : (
        <ul className="v12-recurring" role="list">
          {items.map(({ q, cycle }) => {
            const done = q.status === 'completed';
            return (
              <li key={q.id} className={`v12-recurring__item${done ? ' v12-recurring__item--done' : ''}`}>
                <div className="v12-recurring__head">
                  <span className="v12-recurring__cycle">{cycle}</span>
                  <span className="v12-recurring__xp v12-numeric"><Zap aria-hidden="true" />+{q.xp_reward} XP</span>
                </div>
                <p className="v12-recurring__title">{text(q.name, lang)}</p>
                <p className="v12-page__muted v12-recurring__desc">{text(q.description, lang)}</p>
                {done
                  ? <p className="v12-recurring__done"><CheckCircle2 aria-hidden="true" />{c.completedOn}</p>
                  : <ProgressBar size="sm" tone="reward" label={c.progressLabel} value={q.progress.current} max={Math.max(q.progress.target, 1)} valueText={`${q.progress.current} / ${q.progress.target}`} />}
              </li>
            );
          })}
        </ul>
      );
  }
  return <Panel id="v12-quests-recurring" title={c.recurring} description={c.recurringHint} flush>{body}</Panel>;
}

/* ------------------------------------------------------------------ chains */
function Chains({ gamification, c, lang, onNavigate }: { gamification: GamificationState; c: QuestsCopy; lang: Language; onNavigate: (tab: string) => void }) {
  return (
    <Panel id="v12-quests-chains" title={c.chains}>
      <div className="v12-chains">
        {gamification.quest_chains.map(chain => {
          const destination = chain.next_step ? FACT_DESTINATION[chain.next_step.fact] : undefined;
          const current = chain.completed_at ? chain.steps.length : chain.completed_steps;
          return (
            <section key={chain.slug} className="v12-chain" aria-labelledby={`v12-chain-${chain.slug}`}>
              <div className="v12-chain__head">
                <h3 id={`v12-chain-${chain.slug}`} className="v12-page__h3">{text(chain.name, lang)}</h3>
                <span className="v12-recurring__xp v12-numeric"><Zap aria-hidden="true" />+{chain.xp_reward} XP</span>
              </div>
              <p className="v12-page__muted">{c.chainSteps(Math.min(current, chain.steps.length), chain.steps.length)}</p>
              <StepProgress orientation="vertical" label={text(chain.name, lang)} current={current} statusLabels={c.chainStatus} steps={chain.steps.map(step => ({ id: step.id, label: text(step.name, lang) }))} />
              {chain.next_step && destination && (
                <Button size="sm" variant="secondary" trailingIcon={<ArrowRight />} onClick={() => onNavigate(destination)}>{text(chain.next_step.name, lang)}</Button>
              )}
            </section>
          );
        })}
      </div>
    </Panel>
  );
}

/* ------------------------------------------------------------ achievements */
function Achievements({ gamification, c, lang }: { gamification: GamificationState; c: QuestsCopy; lang: Language }) {
  const list = [...gamification.achievements].sort((a, b) => Number(Boolean(b.earned_at)) - Number(Boolean(a.earned_at)));
  const earned = list.filter(item => item.earned_at).length;
  return (
    <section className="v12-page__section" aria-labelledby="v12-quests-achievements">
      <div className="v12-page__section-head">
        <div>
          <h2 id="v12-quests-achievements" className="v12-page__h2">{c.achievements}</h2>
          {list.length > 0 && <p className="v12-page__muted">{c.achievementsHint(earned, list.length)}</p>}
        </div>
      </div>
      {list.length === 0
        ? <Card padding="none"><EmptyState compact icon={<Award />} title={c.gamificationEmpty} /></Card>
        : (
          <ul className="v12-achievements" role="list">
            {list.map(item => (
              <li key={item.slug} className={`v12-achievement${item.earned_at ? ' v12-achievement--earned' : ''}`}>
                <span className="v12-achievement__icon" aria-hidden="true">{item.earned_at ? <Award /> : <Lock />}</span>
                <div className="v12-achievement__text">
                  <p className="v12-achievement__name">{text(item.name, lang)}</p>
                  <p className="v12-page__muted v12-achievement__desc">{text(item.description, lang)}</p>
                  <p className="v12-achievement__meta"><span>{item.earned_at ? c.earned : c.locked}</span><span className="v12-numeric">+{item.xp_reward} XP</span></p>
                </div>
              </li>
            ))}
          </ul>
        )}
      {gamification.skills.length > 0 && (
        <div className="v12-skills">
          <h3 className="v12-page__h3">{c.skills}</h3>
          <ul role="list" className="v12-skills__list">
            {gamification.skills.map(skill => (
              <li key={skill.skill_id} className="v12-skills__item"><span>{text(skill.name, lang)}</span><span className="v12-numeric">{skill.skill_xp} XP</span></li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
