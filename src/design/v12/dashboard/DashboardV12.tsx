import React, { useState } from 'react';
import { ArrowRight, Bot, Cpu, FileText, Flag, Flame, Layers, Lightbulb, ShieldCheck, Sparkles, Trophy, Zap } from 'lucide-react';
import type { DashboardChromeProps } from '../../../components/applicationChrome';
import type { Language } from '../../../types';
import { resumeChat, useDashboardHistory, type DashboardHistory, type SavedChat } from '../../v11/dashboard/dashboardData';
import { browserReviewMode, REVIEW_LABELS } from '../../v11/shell/reviewMode';
import {
  Alert, Badge, Button, Card, EmptyState, ErrorState, List, ListRow, LoadingState, PageHeader, Panel, ProgressBar,
  QuestCard, Skeleton, SkeletonList, StepProgress,
} from '../ui';
import { DASHBOARD_V12_COPY, type DashboardV12Copy } from './dashboardCopyV12';
import { buildDashboardModel, FACT_DESTINATION, localized, type DashboardModel } from './dashboardModel';

// Chrome ships no Kazakh month names for Intl, so Kazakh dates are formatted explicitly.
const KK_MONTHS = ['қаң.', 'ақп.', 'нау.', 'сәу.', 'мам.', 'мау.', 'шіл.', 'там.', 'қыр.', 'қаз.', 'қар.', 'жел.'];
export const dateLabel = (value: string, lang: Language) => {
  if (!Number.isFinite(Date.parse(value))) return '';
  const date = new Date(value);
  if (lang === 'kk') return `${date.getDate()} ${KK_MONTHS[date.getMonth()]}`;
  return new Intl.DateTimeFormat(lang === 'ru' ? 'ru-KZ' : 'en-GB', { day: 'numeric', month: 'short' }).format(date);
};
const moduleLabel = (id: string, lang: Language) => ({ material: 'MaterialSwap', patent: 'PatentCraft', engi_legal: 'EngiLegal', engi_match: 'EngiMatch' } as Record<string, string>)[id]
  ?? (lang === 'ru' ? 'ИИ-Тьютор' : lang === 'kk' ? 'ЖИ-Тьютор' : 'AI Tutor');
const chatTitle = (chat: SavedChat, c: DashboardV12Copy) => (chat.title && chat.title !== 'New conversation' ? chat.title : c.untitled);

const TOOLS = [
  { id: 'material', name: 'MaterialSwap', Icon: Layers },
  { id: 'patent', name: 'PatentCraft', Icon: Cpu },
  { id: 'engi_legal', name: 'EngiLegal', Icon: ShieldCheck },
] as const;

export type DashboardV12ViewProps = DashboardChromeProps & {
  history: DashboardHistory;
  retryHistory: () => void;
  onResume: (chat: SavedChat) => void;
  handoffError?: boolean;
  mockPreview?: boolean;
};

/** Presentation only. All data and callbacks come from App through the existing Dashboard slot. */
export function DashboardContentV12(props: DashboardV12ViewProps) {
  const { lang, authenticated, onNavigate, history } = props;
  const c = DASHBOARD_V12_COPY[lang];
  const model = buildDashboardModel(props, history);
  return (
    <div className="v12-root v12-dash">
      <PageHeader
        title={c.title}
        description={props.mockPreview ? REVIEW_LABELS[lang].detail : authenticated ? c.subtitle : c.greetingGuest}
      />
      <div className="v12-dash__grid">
        <div className="v12-dash__main">
          <ContinueCard {...props} c={c} model={model} />
          <RecentWork {...props} c={c} model={model} />
          <QuestsSection {...props} c={c} model={model} />
          <section className="v12-dash__tools" aria-labelledby="v12-dash-tools">
            <div>
              <h2 id="v12-dash-tools" className="v12-dash__h2">{c.tools}</h2>
              <p className="v12-dash__muted">{c.toolsHelp}</p>
            </div>
            <div className="v12-dash__tool-list">
              {TOOLS.map(({ id, name, Icon }) => (
                <Button key={id} variant="secondary" size="sm" leadingIcon={<Icon />} onClick={() => onNavigate('ai', id)}>{name}</Button>
              ))}
              <Button variant="ghost" size="sm" trailingIcon={<ArrowRight />} onClick={() => onNavigate('ai')}>{c.openTutor}</Button>
            </div>
          </section>
        </div>
        <aside className="v12-dash__rail" aria-label={c.learning}>
          <ProgressPanel {...props} c={c} model={model} />
          <GoalPanel {...props} c={c} model={model} />
          <OnboardingPanel {...props} c={c} />
          {model.gamification && <ProgressDetails {...props} c={c} model={model} />}
        </aside>
      </div>
    </div>
  );
}

type SectionProps = DashboardV12ViewProps & { c: DashboardV12Copy; model: DashboardModel };

/* ---------------------------------------------------------------- continue */
function ContinueCard({ c, model, lang, authenticated, history, onNavigate, onRequireAuth, onResume, retryHistory, handoffError }: SectionProps) {
  if (model.busy) {
    return (
      <Card padding="lg" className="v12-dash__continue" aria-busy="true">
        <LoadingState label={c.loading} />
        <div className="v12-dash__skeleton"><Skeleton width="45%" height={20} /><Skeleton width="90%" /><Skeleton width="70%" /></div>
      </Card>
    );
  }
  if (authenticated && history.status === 'error') {
    return (
      <ErrorState
        title={c.historyError}
        description={c.historyErrorHelp}
        action={<><Button size="sm" variant="secondary" onClick={retryHistory}>{c.retry}</Button><Button size="sm" variant="ghost" onClick={() => onNavigate('ai', 'tutor')}>{c.openTutor}</Button></>}
      />
    );
  }
  const current = model.current;
  if (!current) {
    return (
      <Card padding="lg" tone="ai" className="v12-dash__continue v12-dash__continue--start">
        <div className="v12-dash__continue-top"><Badge tone="ai" icon={<Sparkles />}>{c.current}</Badge></div>
        <h2 className="v12-dash__title">{authenticated ? c.freshTitle : c.guestTitle}</h2>
        <p className="v12-dash__muted">{authenticated ? c.freshBody : c.guestBody}</p>
        <ol className="v12-dash__start-steps">
          <li><span className="v12-numeric">1</span>{c.step1}</li>
          <li><span className="v12-numeric">2</span>{c.step2}</li>
          <li><span className="v12-numeric">3</span>{c.step3}</li>
        </ol>
        <div className="v12-dash__actions">
          {authenticated
            ? <Button variant="primary" size="lg" trailingIcon={<ArrowRight />} onClick={() => onNavigate('ai', 'tutor')}>{c.start}</Button>
            : <><Button variant="primary" size="lg" trailingIcon={<ArrowRight />} onClick={onRequireAuth}>{c.signIn}</Button><Button variant="ghost" size="lg" leadingIcon={<Bot />} onClick={() => onNavigate('ai', 'tutor')}>{c.openTutor}</Button></>}
        </div>
      </Card>
    );
  }
  const attempt = history.previewStatus === 'loading' ? c.loading : history.previewStatus === 'error' ? c.previewError : history.attempt || c.noAttempt;
  return (
    <Card padding="lg" tone="ai" elevation="raised" className="v12-dash__continue">
      <div className="v12-dash__continue-top">
        <Badge tone="ai" icon={<Sparkles />}>{moduleLabel(current.module, lang)}</Badge>
        <span className="v12-dash__meta">{c.saved}{dateLabel(current.updatedAt, lang) && ` · ${dateLabel(current.updatedAt, lang)}`}</span>
      </div>
      <h2 className="v12-dash__title">{chatTitle(current, c)}</h2>
      <figure className="v12-dash__attempt">
        <figcaption><FileText aria-hidden="true" />{c.attempt}</figcaption>
        <blockquote>{attempt}</blockquote>
      </figure>
      <div className="v12-dash__next">
        <Lightbulb aria-hidden="true" />
        <p><span className="v12-dash__next-label">{c.next}.</span> {c.resumeHelp}</p>
      </div>
      <div className="v12-dash__actions">
        <Button variant="primary" size="lg" trailingIcon={<ArrowRight />} onClick={() => onResume(current)}>{c.resume}</Button>
        <Button variant="ghost" size="lg" onClick={() => onNavigate('ai', 'tutor')}>{c.allWork}</Button>
      </div>
      {handoffError && <Alert tone="danger" live>{c.handoffError}</Alert>}
    </Card>
  );
}

/* ------------------------------------------------------------------ recent */
function RecentWork({ c, model, lang, authenticated, history, onNavigate, onResume, retryHistory }: SectionProps) {
  let body: React.ReactNode;
  if (model.busy) body = <SkeletonList rows={2} label={c.loading} />;
  else if (authenticated && history.status === 'error') body = <div className="v12-dash__inset"><Alert tone="danger" live action={<Button size="sm" variant="secondary" onClick={retryHistory}>{c.retry}</Button>}>{c.historyError}</Alert></div>;
  else if (model.recent.length) {
    body = (
      <List>
        {model.recent.map(chat => (
          <ListRow key={chat.id} as="button" onClick={() => onResume(chat)} leading={<FileText />} title={chatTitle(chat, c)} description={moduleLabel(chat.module, lang)} meta={<time dateTime={chat.updatedAt}>{dateLabel(chat.updatedAt, lang)}</time>} />
        ))}
      </List>
    );
  } else body = <EmptyState compact headingLevel={3} title={authenticated ? c.recentEmpty : c.noProgress} description={authenticated ? c.emptyRecent : undefined} />;
  return (
    <Panel id="v12-dash-recent" title={c.recent} flush actions={<Button variant="ghost" size="sm" trailingIcon={<ArrowRight />} onClick={() => onNavigate('ai', 'tutor')}>{c.allWork}</Button>}>
      {body}
    </Panel>
  );
}

/* ------------------------------------------------------------------ quests */
function QuestsSection({ c, model, lang, authenticated, onNavigate }: SectionProps) {
  const quests = model.activeQuests;
  const catalog = model.catalogQuests;
  let body: React.ReactNode;
  if (model.pending) body = <div className="v12-dash__quest-grid"><Skeleton height={140} radius="md" /><Skeleton height={140} radius="md" /></div>;
  else if (authenticated && model.progress.kind === 'account-error') body = <Alert tone="warning">{c.accountError}</Alert>;
  // Same presentation as the other dashboard empty states: a bordered surface with the section icon.
  else if (!quests.length && !catalog.length) body = <Card padding="none" className="v12-dash__quest-empty"><EmptyState compact icon={<Flag />} headingLevel={3} title={c.questEmpty} /></Card>;
  else {
    body = (
      <div className="v12-dash__quest-grid">
        {quests.map(quest => (
          <QuestCard
            key={quest.id}
            category={quest.cycle_key.includes('W') ? c.weekly : c.daily}
            title={localized(quest.name, lang)}
            description={localized(quest.description, lang)}
            rewardXp={quest.xp_reward}
            rewardLabel={`${c.rewardLabel}: ${quest.xp_reward} XP`}
            progress={{ value: quest.progress.current, max: quest.progress.target, label: c.questProgress, valueText: `${quest.progress.current} / ${quest.progress.target}` }}
            status="active"
            statusLabel={c.inProgress}
            action={<Button size="sm" variant="secondary" trailingIcon={<ArrowRight />} onClick={() => onNavigate('quests')}>{c.openQuest}</Button>}
          />
        ))}
        {catalog.map(quest => (
          <QuestCard
            key={quest.id}
            title={lang === 'kk' ? quest.name_kk : lang === 'en' ? quest.name_en : quest.name}
            description={lang === 'kk' ? quest.desc_kk : lang === 'en' ? quest.desc_en : quest.desc}
            rewardXp={quest.xp}
            rewardLabel={`${c.rewardLabel}: ${quest.xp} XP`}
            status="available"
            statusLabel={c.available}
            action={<Button size="sm" variant="secondary" trailingIcon={<ArrowRight />} onClick={() => onNavigate('quests')}>{c.openQuest}</Button>}
          />
        ))}
      </div>
    );
  }
  return (
    <section className="v12-dash__section" aria-labelledby="v12-dash-quests">
      <div className="v12-dash__section-head">
        <h2 id="v12-dash-quests" className="v12-dash__h2">{quests.length ? c.activeQuests : c.quests}</h2>
        <Button variant="ghost" size="sm" trailingIcon={<ArrowRight />} onClick={() => onNavigate('quests')}>{c.allQuests}</Button>
      </div>
      {body}
    </section>
  );
}

/* ---------------------------------------------------------------- progress */
function ProgressPanel({ c, model, onNavigate }: SectionProps) {
  const p = model.progress;
  let body: React.ReactNode;
  if (p.kind === 'guest') {
    body = (
      <div className="v12-dash__stack">
        <p className="v12-dash__muted">{c.noProgress}</p>
      </div>
    );
  } else if (p.kind === 'loading') {
    body = <div className="v12-dash__stack" role="status" aria-label={c.loading}><Skeleton height={28} width="50%" /><Skeleton height={8} /><Skeleton width="70%" /></div>;
  } else if (p.kind === 'account-error') {
    body = <Alert tone="danger" live>{c.accountError}</Alert>;
  } else {
    body = (
      <div className="v12-dash__stack">
        {p.gamificationError && <Alert tone="warning" live>{c.progressError} {c.stale}</Alert>}
        <div className="v12-dash__xp">
          <span className="v12-dash__xp-icon" aria-hidden="true"><Zap /></span>
          <div>
            <p className="v12-dash__xp-value v12-numeric">{p.xp.toLocaleString(undefined)} <span>XP</span></p>
            <p className="v12-dash__muted">{c.xp}</p>
          </div>
        </div>
        {p.levelProgress && (
          <ProgressBar
            tone="reward"
            label={c.toNextLevel(p.level + 1)}
            value={p.levelProgress.into}
            max={Math.max(p.levelProgress.needed, 1)}
            valueText={`${p.levelProgress.into} / ${p.levelProgress.needed} XP`}
          />
        )}
        <dl className="v12-dash__facts">
          <div><dt><Trophy aria-hidden="true" />{c.level}</dt><dd className="v12-numeric">{p.level}</dd></div>
          {p.streak !== undefined && <div><dt><Flame aria-hidden="true" />{c.streak}</dt><dd className="v12-numeric">{p.streak} {c.days}</dd></div>}
          <div><dt><Sparkles aria-hidden="true" />{c.completed}</dt><dd className="v12-numeric">{p.completedQuests}</dd></div>
        </dl>
        <Button variant="ghost" size="sm" trailingIcon={<ArrowRight />} onClick={() => onNavigate('profile')} className="v12-dash__link">{c.reopen}</Button>
      </div>
    );
  }
  return <Panel id="v12-dash-progress" title={c.progressTitle} headingLevel={2}>{body}</Panel>;
}

/* -------------------------------------------------------------------- goal */
function GoalPanel({ c, model, lang, authenticated, gamificationStatus, onNavigate }: SectionProps) {
  const chain = model.chain;
  let body: React.ReactNode;
  if (model.pending) body = <div className="v12-dash__stack" role="status" aria-label={c.loading}><Skeleton width="60%" height={16} /><Skeleton /><Skeleton width="80%" /></div>;
  else if (authenticated && gamificationStatus === 'error') body = <p className="v12-dash__muted">{c.progressError}</p>;
  else if (chain && chain.next_step) {
    const destination = model.nextDestination;
    body = (
      <div className="v12-dash__stack">
        <div>
          <p className="v12-dash__eyebrow">{c.goal}</p>
          <h3 className="v12-dash__h3">{localized(chain.name, lang)}</h3>
          <p className="v12-dash__muted">{localized(chain.description, lang)}</p>
        </div>
        <StepProgress
          orientation="vertical"
          label={localized(chain.name, lang)}
          steps={chain.steps.map(step => ({ id: step.id, label: localized(step.name, lang) }))}
          current={chain.completed_steps}
          statusLabels={c.chainStatus}
        />
        {destination && <Button variant="secondary" trailingIcon={<ArrowRight />} onClick={() => onNavigate(destination)}>{localized(chain.next_step.name, lang)}</Button>}
      </div>
    );
  } else {
    body = (
      <div className="v12-dash__stack">
        <div>
          <p className="v12-dash__eyebrow">{c.goal}</p>
          <h3 className="v12-dash__h3">{c.noGoal}</h3>
          <p className="v12-dash__muted">{authenticated ? c.goalEmptyHelp : c.noProgress}</p>
        </div>
        <Button variant="secondary" trailingIcon={<ArrowRight />} onClick={() => onNavigate('roadmap')}>{c.fallbackNext}</Button>
      </div>
    );
  }
  return <Panel id="v12-dash-goal" title={c.learning} headingLevel={2}>{body}</Panel>;
}

/* -------------------------------------------------------------- onboarding */
function OnboardingPanel({ c, authenticated, betaStatus, betaParticipant, betaCompleting, onNavigate, onRetryOnboarding, onCompleteOnboarding }: DashboardV12ViewProps & { c: DashboardV12Copy }) {
  if (!authenticated) return null;
  if (betaStatus === 'loading') return <Card padding="none"><LoadingState label={c.loading} /></Card>;
  if (betaStatus === 'error') return <ErrorState title={c.onboardingError} action={<Button size="sm" variant="secondary" onClick={onRetryOnboarding}>{c.retry}</Button>} />;
  if (!betaParticipant || betaParticipant.onboarding_completed_at) return null;
  const steps: Array<[string, string]> = [['profile', c.reopen], ['ai', c.openTutor], ['quests', c.openQuest], ['projects', c.projects]];
  return (
    <Panel id="v12-dash-onboarding" title={c.onboarding} headingLevel={2} flush footer={<Button variant="primary" size="sm" loading={betaCompleting} onClick={onCompleteOnboarding}>{betaCompleting ? c.loading : c.completeOnboarding}</Button>}>
      <List>
        {steps.map(([tab, label]) => <ListRow key={tab} as="button" onClick={() => onNavigate(tab)} title={label} />)}
      </List>
    </Panel>
  );
}

/* ------------------------------------------------- XP, achievements, skills */
function ProgressDetails({ c, model, lang, onNavigate }: SectionProps) {
  const state = model.gamification!;
  const text = (value: Parameters<typeof localized>[0]) => localized(value, lang);
  return (
    <details className="v12-dash__details">
      <summary>{c.detailsTitle}</summary>
      <div className="v12-dash__details-body">
        <dl className="v12-dash__facts">
          <div><dt>{c.streak}</dt><dd className="v12-numeric">{state.streak.current}</dd></div>
          <div><dt>{c.longest}</dt><dd className="v12-numeric">{state.streak.longest}</dd></div>
        </dl>
        {[{ label: c.daily, items: state.daily_quests }, { label: c.weekly, items: state.weekly_quests }].map(group => (
          <section key={group.label}>
            <h3 className="v12-dash__h4">{group.label}</h3>
            {group.items.length
              ? <ul className="v12-dash__plain">{group.items.map(item => <li key={item.id}><strong>{text(item.name)}</strong> <span className="v12-numeric">{item.progress.current} / {item.progress.target} · {item.xp_reward} XP</span></li>)}</ul>
              : <p className="v12-dash__muted">{c.questEmpty}</p>}
          </section>
        ))}
        <section>
          <h3 className="v12-dash__h4">{c.achievements}</h3>
          {state.achievements.length
            ? <ul className="v12-dash__plain">{state.achievements.map(item => <li key={item.slug}><strong>{text(item.name)}</strong> <span>{item.earned_at ? c.earnedState : c.locked} · {item.xp_reward} XP</span></li>)}</ul>
            : <p className="v12-dash__muted">{c.noRewards}</p>}
        </section>
        <section>
          <h3 className="v12-dash__h4">{c.skills}</h3>
          {state.skills.length
            ? <ul className="v12-dash__plain">{state.skills.map(item => <li key={item.skill_id}>{text(item.name)} · <span className="v12-numeric">{item.skill_xp} XP</span></li>)}</ul>
            : <p className="v12-dash__muted">{c.progressEmpty}</p>}
        </section>
        <section>
          <h3 className="v12-dash__h4">{c.chains}</h3>
          {state.quest_chains.length
            ? <ul className="v12-dash__plain">{state.quest_chains.map(chain => (
              <li key={chain.slug}>
                <strong>{text(chain.name)}</strong> <span className="v12-numeric">{c.chainStep(chain.completed_steps, chain.steps.length)}</span>
                {chain.next_step && FACT_DESTINATION[chain.next_step.fact] && (
                  <Button variant="ghost" size="sm" onClick={() => onNavigate(FACT_DESTINATION[chain.next_step!.fact])}>{text(chain.next_step.name)}</Button>
                )}
              </li>
            ))}</ul>
            : <p className="v12-dash__muted">{c.noGoal}</p>}
        </section>
        <p className="v12-dash__note">{c.tutorialNote}</p>
      </div>
    </details>
  );
}

/* --------------------------------------------------------------- container */
export function DashboardV12(props: DashboardChromeProps) {
  const { history, retry } = useDashboardHistory(props.authenticated ? props.userId : null);
  const [handoffError, setHandoffError] = useState(false);
  const resume = (chat: SavedChat) => {
    try { setHandoffError(!props.userId || !resumeChat(window.sessionStorage, props.userId, chat, props.onNavigate)); }
    catch { setHandoffError(true); }
  };
  return <DashboardContentV12 {...props} history={history} retryHistory={retry} onResume={resume} handoffError={handoffError} mockPreview={browserReviewMode().mock} />;
}
