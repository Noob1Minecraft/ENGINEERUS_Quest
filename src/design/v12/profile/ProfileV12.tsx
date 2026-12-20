import React, { useState } from 'react';
import { BarChart3, CheckCircle2, Circle, ExternalLink, Flame, LockKeyhole, LogOut, Search, ShieldCheck, Sparkles, Trophy, UserRound, UsersRound, X } from 'lucide-react';
import type { ProfileController } from '../../../components/profileController';
import type { GamificationState } from '../../../gamification/gamificationApi';
import type { Language, PublicProfile, TaxonomyItem } from '../../../types';
import { Alert, Badge, Button, Card, Checkbox, EmptyState, IconButton, Input, PageHeader, ProgressBar, Select, SkeletonList, Switch, TabPanel, Tabs, Textarea } from '../ui';
import { cx } from '../ui/utils';
import { PROFILE_V12_COPY, type ProfileV12Copy } from './profileCopy';

const LOCALE: Record<Language, string> = { ru: 'ru-RU', kk: 'kk-KZ', en: 'en-GB' };
const KK_MONTHS = ['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым', 'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан'];
const MODULE_NAMES: Record<string, string> = { tutor: 'Tutor AI', material: 'MaterialSwap', patent: 'PatentCraft', legal: 'EngiLegal', engi_legal: 'EngiLegal', match: 'EngiMatch', engimatch: 'EngiMatch' };

export const taxonomyLabel = (item: TaxonomyItem, lang: Language) => item[`label_${lang}`] || item.label_ru || item.slug;
const localized = (value: Partial<Record<Language, string>>, lang: Language) => value[lang] || value.ru || value.en || '';

export function formatDay(value: string | null, lang: Language): string {
  if (!value) return '';
  const date = new Date(value.length === 10 ? `${value}T00:00:00` : value);
  if (Number.isNaN(date.getTime())) return '';
  return lang === 'kk' ? `${date.getDate()} ${KK_MONTHS[date.getMonth()]} ${date.getFullYear()}` : date.toLocaleDateString(LOCALE[lang], { day: 'numeric', month: 'long', year: 'numeric' });
}

export type GamificationStatus = 'idle' | 'loading' | 'ready' | 'error';
export type ProfilePageProps = {
  controller: ProfileController;
  gamification: GamificationState | null;
  gamificationStatus: GamificationStatus;
  onNavigate: (tab: string) => void;
  /** Section shown first (defaults to the profile). */
  initialSection?: 'profile' | 'stats';
};

/**
 * V12 Profile. Profile data, validation, saving, settings, search and sign-out belong to ProfileTab
 * (controller). Statistics show the App's authenticated GamificationState and account.progress only.
 */
export function ProfileV12({ controller: c, gamification, gamificationStatus, onNavigate, initialSection = 'profile' }: ProfilePageProps) {
  const t = PROFILE_V12_COPY[c.lang];
  const [section, setSection] = useState<'profile' | 'stats'>(initialSection);
  const tab = c.mode === 'discover' ? 'discover' : section;
  const header = (
    <PageHeader eyebrow={t.eyebrow} title={c.copy.title} description={c.copy.subtitle} headingId="v12-profile-title" />
  );

  if (!c.authenticated) {
    return (
      <div className="v12-root v12-page v12-profile">
        {header}
        <div className="v12-profile__guest">
          <EmptyState icon={<LockKeyhole />} title={t.guestTitle} description={c.copy.subtitle} actions={<Button variant="primary" onClick={c.requireAuth}>{t.signIn}</Button>} />
        </div>
      </div>
    );
  }
  if (c.loading) {
    return <div className="v12-root v12-page v12-profile">{header}<SkeletonList rows={4} label={t.loading} /></div>;
  }
  const account = c.account;
  if (!account || !account.profile || !account.private_settings) {
    return <div className="v12-root v12-page v12-profile">{header}<Alert tone="danger" live>{t.loadFailed}</Alert></div>;
  }

  const select = (id: string) => {
    if (id === 'discover') { c.setMode('discover'); return; }
    c.setMode('owner');
    setSection(id as 'profile' | 'stats');
  };
  const failure = c.error || c.taxonomyError || c.publicError;

  return (
    <div className="v12-root v12-page v12-profile">
      <PageHeader eyebrow={t.eyebrow} title={c.copy.title} description={c.copy.subtitle} headingId="v12-profile-title">
        <Tabs
          id="v12-profile"
          label={t.tabsLabel}
          value={tab}
          onValueChange={select}
          items={[
            { id: 'profile', label: t.tabProfile, icon: <UserRound /> },
            { id: 'stats', label: t.tabStats, icon: <BarChart3 /> },
            { id: 'discover', label: t.tabDiscover, icon: <UsersRound /> },
          ]}
        />
      </PageHeader>
      {(c.notice || failure) && (
        <Alert tone={failure ? 'danger' : 'success'} live className="v12-profile__notice">{failure || c.notice}</Alert>
      )}
      <TabPanel tabsId="v12-profile" item="profile" value={tab}><OwnerProfile c={c} t={t} onStats={() => select('stats')} /></TabPanel>
      <TabPanel tabsId="v12-profile" item="stats" value={tab}><Statistics c={c} t={t} gamification={gamification} status={gamificationStatus} onNavigate={onNavigate} /></TabPanel>
      <TabPanel tabsId="v12-profile" item="discover" value={tab}><Discover c={c} t={t} /></TabPanel>
    </div>
  );
}

/* ------------------------------------------------------------------ owner */

function Avatar({ profile, lang, size = 'lg' }: { profile: PublicProfile; lang: Language; size?: 'md' | 'lg' }) {
  const name = profile.display_name || profile.username || 'Engineer';
  if (profile.avatar_url) return <img className={cx('v12-profile__avatar', `v12-profile__avatar--${size}`)} src={profile.avatar_url} alt={name} />;
  return <span className={cx('v12-profile__avatar', `v12-profile__avatar--${size}`)} role="img" aria-label={name}>{name.slice(0, 1).toLocaleUpperCase(LOCALE[lang])}</span>;
}

function Chips({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="v12-profile__chips">
      <h4>{title}</h4>
      {items.length ? <ul role="list">{items.map(item => <li key={item}>{item}</li>)}</ul> : <p className="v12-profile__muted">—</p>}
    </div>
  );
}

function OwnerProfile({ c, t, onStats }: { c: ProfileController; t: ProfileV12Copy; onStats: () => void }) {
  const account = c.account!;
  const profile = account.profile;
  const settings = account.private_settings;
  const labels = c.labels;
  const name = profile.display_name || profile.username || 'Engineer';
  const done = c.completionSteps.filter(step => step.complete).length;
  return (
    <div className="v12-profile__grid">
      <section className="v12-profile__main" aria-labelledby="v12-profile-identity">
        <Card padding="lg" className="v12-profile__identity">
          <Avatar profile={profile} lang={c.lang} />
          <div className="v12-profile__who">
            <p className="v12-profile__eyebrow">{labels.identity}</p>
            <h2 id="v12-profile-identity">{name}</h2>
            {profile.username && <p className="v12-profile__handle">@{profile.username}</p>}
            <p className="v12-profile__summary">
              <span className="v12-numeric">{t.level(account.progress.level)}</span> · <span className="v12-numeric">{t.xp(account.progress.total_xp)}</span>
              {' · '}<button type="button" className="v12-profile__link" onClick={onStats}>{t.openStats}</button>
            </p>
          </div>
          <Button variant={c.editing ? 'ghost' : 'secondary'} onClick={c.toggleEditing} aria-expanded={c.editing} aria-controls="v12-profile-body">
            {c.editing ? c.copy.cancel : c.copy.editAction}
          </Button>
        </Card>

        <div id="v12-profile-body">
          {c.editing ? <EditForm c={c} t={t} /> : (
            <Card padding="lg" className="v12-profile__view">
              <section aria-labelledby="v12-profile-about">
                <h3 id="v12-profile-about">{t.about}</h3>
                {profile.bio ? <p className="v12-profile__bio">{profile.bio}</p> : <p className="v12-profile__muted">{t.noBio}</p>}
              </section>
              <section aria-labelledby="v12-profile-details">
                <h3 id="v12-profile-details">{t.details}</h3>
                <dl className="v12-profile__facts">
                  <div><dt>{labels.university}</dt><dd>{profile.university_name || '—'}</dd></div>
                  <div><dt>{labels.discipline}</dt><dd>{profile.primary_discipline ? taxonomyLabel(profile.primary_discipline, c.lang) : '—'}</dd></div>
                  <div><dt>{labels.visibility}</dt><dd>{labels[profile.profile_visibility]}</dd></div>
                  <div><dt>{labels.portfolioVisibility}</dt><dd>{labels[profile.portfolio_visibility]}</dd></div>
                </dl>
                <Badge tone={profile.available_for_projects ? 'success' : 'neutral'}>{profile.available_for_projects ? labels.available : labels.unavailable}</Badge>
              </section>
              <section aria-labelledby="v12-profile-focus" className="v12-profile__focus">
                <h3 id="v12-profile-focus">{labels.engineering}</h3>
                <Chips title={labels.skills} items={profile.skills.map(item => taxonomyLabel(item, c.lang))} />
                <Chips title={labels.tools} items={profile.tools.map(item => taxonomyLabel(item, c.lang))} />
                <Chips title={labels.interests} items={profile.interests.map(item => taxonomyLabel(item, c.lang))} />
                <Chips title={labels.languages} items={profile.languages.map(item => item.language_code.toUpperCase())} />
                <p className="v12-profile__note">{labels.learningNote}</p>
              </section>
              {profile.portfolio_url && (
                <a className="v12-profile__portfolio" href={profile.portfolio_url} target="_blank" rel="noreferrer">
                  {t.openPortfolio}<ExternalLink aria-hidden="true" />
                </a>
              )}
            </Card>
          )}
        </div>
      </section>

      <aside className="v12-profile__aside">
        <Card padding="lg" className="v12-profile__side" aria-labelledby="v12-profile-completion">
          <h2 id="v12-profile-completion">{labels.completion}</h2>
          <p className="v12-profile__muted">{labels.editHint}</p>
          <ProgressBar value={done} max={c.completionSteps.length || 1} label={labels.completion} showLabel={false} valueText={t.completionValue(done, c.completionSteps.length)} tone={done === c.completionSteps.length ? 'success' : 'accent'} />
          <p className="v12-profile__count v12-numeric">{t.completionValue(done, c.completionSteps.length)}</p>
          <ul className="v12-profile__steps" role="list">
            {c.completionSteps.map(step => (
              <li key={step.id} className={step.complete ? 'is-done' : undefined}>
                {step.complete ? <CheckCircle2 aria-hidden="true" /> : <Circle aria-hidden="true" />}
                <span>{step.label}</span>
              </li>
            ))}
          </ul>
          {c.completionSteps.every(step => step.complete)
            ? <p className="v12-profile__done">{labels.completionDone}</p>
            : !c.editing && <Button variant="secondary" size="sm" onClick={c.startEditing}>{c.copy.editAction}</Button>}
        </Card>

        <Card padding="lg" className="v12-profile__side" aria-labelledby="v12-profile-settings">
          <h2 id="v12-profile-settings"><ShieldCheck aria-hidden="true" />{c.copy.settings}</h2>
          <p className="v12-profile__muted">{t.settingsHint}</p>
          <Select
            label={t.preferredLang}
            value={settings.preferred_lang}
            disabled={c.saving}
            onChange={event => c.saveSettings({ preferred_lang: event.target.value as Language })}
            options={[{ value: 'ru', label: 'Русский' }, { value: 'kk', label: 'Қазақша' }, { value: 'en', label: 'English' }]}
          />
          <Switch label={t.invitations} checked={settings.allow_project_invitations} disabled={c.saving} onChange={event => c.saveSettings({ allow_project_invitations: event.target.checked })} />
          <Switch label={t.directMessages} checked={settings.allow_direct_messages} disabled={c.saving} onChange={event => c.saveSettings({ allow_direct_messages: event.target.checked })} />
          <p className="v12-profile__autosave"><CheckCircle2 aria-hidden="true" />{t.autosave}</p>
        </Card>

        <Card padding="lg" className="v12-profile__side" aria-labelledby="v12-profile-account">
          <h2 id="v12-profile-account">{t.account}</h2>
          <Button variant="danger" leadingIcon={<LogOut />} loading={c.signingOut} disabled={c.signingOut} onClick={c.signOut} className="v12-profile__signout">
            {c.signingOut ? c.copy.signingOut : c.copy.signOut}
          </Button>
        </Card>
      </aside>
    </div>
  );
}

function Picker({ title, items, selected, lang, onChange }: { title: string; items: Array<{ id: string; label: string }>; selected: string[]; lang: Language; onChange: (ids: string[]) => void }) {
  return (
    <fieldset className="v12-profile__picker">
      <legend>{title} <span className="v12-numeric">({selected.length})</span></legend>
      <div className="v12-profile__picker-list" lang={lang}>
        {items.map(item => (
          <Checkbox
            key={item.id}
            label={item.label}
            checked={selected.includes(item.id)}
            onChange={event => onChange(event.target.checked ? [...selected, item.id] : selected.filter(id => id !== item.id))}
          />
        ))}
      </div>
    </fieldset>
  );
}

function EditForm({ c, t }: { c: ProfileController; t: ProfileV12Copy }) {
  const l = c.labels;
  const f = c.form;
  const set = <K extends keyof typeof f>(key: K, value: (typeof f)[K]) => c.setForm(current => ({ ...current, [key]: value }));
  const visibility = [{ value: 'public', label: l.public }, { value: 'authenticated', label: l.authenticated }, { value: 'private', label: l.private }];
  const invalid = Boolean(c.usernameError || c.portfolioError || c.avatarError);
  const tax = c.taxonomies;
  return (
    <Card padding="lg" className="v12-profile__edit">
      <form onSubmit={event => { event.preventDefault(); c.saveProfile(); }} aria-labelledby="v12-profile-edit-title" noValidate>
        <h3 id="v12-profile-edit-title" className="v12-profile__edit-title">{t.editTitle}</h3>
        <p className="v12-profile__muted">{l.editHint}</p>

        <fieldset className="v12-profile__group">
          <legend>{t.identityFields}</legend>
          <div className="v12-profile__fields">
            <Input label={l.username} value={f.username} maxLength={50} required error={c.usernameError || undefined} onChange={event => set('username', event.target.value)} autoComplete="username" />
            <Input label={l.displayName} value={f.display_name} maxLength={100} onChange={event => set('display_name', event.target.value)} autoComplete="name" />
            <Input label={l.avatar} type="url" value={f.avatar_url} maxLength={2048} error={c.avatarError || undefined} onChange={event => set('avatar_url', event.target.value)} inputMode="url" />
            <Input label={l.university} value={f.university_name} maxLength={200} onChange={event => set('university_name', event.target.value)} />
            <Input label={l.portfolio} type="url" value={f.portfolio_url} maxLength={2048} error={c.portfolioError || undefined} onChange={event => set('portfolio_url', event.target.value)} inputMode="url" />
            <Select label={l.discipline} value={f.primary_discipline_id} onChange={event => set('primary_discipline_id', event.target.value)} options={[{ value: '', label: '—' }, ...(tax?.disciplines ?? []).map(item => ({ value: item.id, label: taxonomyLabel(item, c.lang) }))]} />
            <Textarea className="v12-profile__wide" label={l.bio} value={f.bio} maxLength={2000} rows={5} hint={<span className="v12-numeric">{t.bioCounter(f.bio.length)}</span>} onChange={event => set('bio', event.target.value)} />
          </div>
        </fieldset>

        <fieldset className="v12-profile__group">
          <legend>{t.privacyFields}</legend>
          <div className="v12-profile__fields">
            <Select label={l.visibility} value={f.profile_visibility} options={visibility} onChange={event => set('profile_visibility', event.target.value as typeof f.profile_visibility)} />
            <Select label={l.portfolioVisibility} value={f.portfolio_visibility} options={visibility} onChange={event => set('portfolio_visibility', event.target.value as typeof f.portfolio_visibility)} />
            <Checkbox className="v12-profile__wide" label={l.available} checked={f.available_for_projects} onChange={event => set('available_for_projects', event.target.checked)} />
          </div>
        </fieldset>

        <fieldset className="v12-profile__group">
          <legend>{t.focusFields}</legend>
          {tax ? (
            <div className="v12-profile__pickers">
              <Picker title={l.skills} lang={c.lang} items={tax.skills.map(item => ({ id: item.id, label: taxonomyLabel(item, c.lang) }))} selected={f.skills} onChange={ids => set('skills', ids)} />
              <Picker title={l.tools} lang={c.lang} items={tax.tools.map(item => ({ id: item.id, label: taxonomyLabel(item, c.lang) }))} selected={f.tools} onChange={ids => set('tools', ids)} />
              <Picker title={l.interests} lang={c.lang} items={tax.interests.map(item => ({ id: item.id, label: taxonomyLabel(item, c.lang) }))} selected={f.interests} onChange={ids => set('interests', ids)} />
              <Picker title={l.languages} lang={c.lang} items={c.languageOptions.map(item => ({ id: item.code, label: item.label }))} selected={f.languages} onChange={ids => set('languages', ids)} />
            </div>
          ) : !c.taxonomyError && <p className="v12-profile__muted" role="status">{t.taxonomiesLoading}</p>}
        </fieldset>

        <div className="v12-profile__actions">
          {c.dirty ? <span role="status" className="v12-profile__unsaved">{l.unsaved}</span> : <span />}
          <div className="v12-profile__buttons">
            <Button type="button" variant="ghost" onClick={c.toggleEditing}>{c.copy.cancel}</Button>
            <Button type="submit" variant="primary" loading={c.saving} disabled={c.saving || invalid || !c.dirty}>{c.saving ? c.copy.saving : c.copy.save}</Button>
          </div>
        </div>
      </form>
    </Card>
  );
}

/* ------------------------------------------------------------- statistics */

function Statistics({ c, t, gamification: g, status, onNavigate }: { c: ProfileController; t: ProfileV12Copy; gamification: GamificationState | null; status: GamificationStatus; onNavigate: (tab: string) => void }) {
  const progress = c.account!.progress;
  const completed = c.account!.completed_quests.length;
  const modules = [...new Set(progress.modules_used)];
  return (
    <div className="v12-stats">
      <header className="v12-stats__intro">
        <h2>{t.statsTitle}</h2>
        <p className="v12-profile__muted">{t.statsIntro}</p>
      </header>
      {!g && status === 'error' && <Alert tone="danger" live>{t.statsError}</Alert>}
      {!g && status !== 'error' && <SkeletonList rows={3} label={t.statsLoading} />}
      {g && (
        <div className="v12-stats__top">
          <Card padding="lg" className="v12-stats__level" aria-labelledby="v12-stats-level">
            <h3 id="v12-stats-level"><Trophy aria-hidden="true" />{t.levelTitle}</h3>
            <p className="v12-stats__big v12-numeric">{t.levelValue(g.progression.level)}</p>
            <ProgressBar
              value={g.progression.xp_into_level}
              max={Math.max(1, g.progression.xp_needed_for_next_level)}
              label={t.nextLevel(g.progression.level + 1)}
              valueText={t.levelProgress(g.progression.xp_into_level, g.progression.xp_needed_for_next_level)}
            />
            <dl className="v12-stats__pairs"><div><dt>{t.totalXp}</dt><dd className="v12-numeric">{g.progression.total_xp} XP</dd></div></dl>
          </Card>
          <Card padding="lg" className="v12-stats__streak" aria-labelledby="v12-stats-streak">
            <h3 id="v12-stats-streak"><Flame aria-hidden="true" />{t.streak}</h3>
            <p className="v12-stats__big v12-numeric">{t.days(g.streak.current)}</p>
            <dl className="v12-stats__pairs">
              <div><dt>{t.streakLongest}</dt><dd className="v12-numeric">{t.days(g.streak.longest)}</dd></div>
              <div><dt>{t.lastActive}</dt><dd>{g.streak.last_active_date ? formatDay(g.streak.last_active_date, c.lang) : t.never}</dd></div>
            </dl>
          </Card>
        </div>
      )}

      <Card padding="lg" aria-labelledby="v12-stats-activity">
        <h3 id="v12-stats-activity" className="v12-stats__h3">{t.activity}</h3>
        <p className="v12-profile__muted">{t.activityNote}</p>
        <dl className="v12-stats__tiles">
          <div><dt>{t.requests}</dt><dd className="v12-numeric">{progress.requests_count}</dd></div>
          <div><dt>{t.materials}</dt><dd className="v12-numeric">{progress.material_count}</dd></div>
          <div><dt>{t.patents}</dt><dd className="v12-numeric">{progress.patent_count}</dd></div>
          <div><dt>{t.questsDone}</dt><dd className="v12-numeric">{completed}</dd></div>
          <div className="v12-stats__modules"><dt>{t.modules}</dt><dd><span className="v12-numeric">{modules.length}</span>{modules.length > 0 && <span className="v12-stats__module-list">{modules.map(id => MODULE_NAMES[id] ?? id).join(' · ')}</span>}</dd></div>
        </dl>
      </Card>

      {g && (
        <>
          <Card padding="lg" aria-labelledby="v12-stats-achievements">
            <div className="v12-stats__head">
              <h3 id="v12-stats-achievements" className="v12-stats__h3">{t.achievements}</h3>
              {g.achievements.length > 0 && <Badge tone="reward">{t.achievementsCount(g.achievements.filter(a => a.earned_at).length, g.achievements.length)}</Badge>}
            </div>
            {g.achievements.length === 0
              ? <p className="v12-profile__muted">{t.noAchievements}</p>
              : (
                <ul className="v12-stats__achievements" role="list">
                  {[...g.achievements].sort((a, b) => Number(Boolean(b.earned_at)) - Number(Boolean(a.earned_at))).map(item => (
                    <li key={item.slug} className={item.earned_at ? 'is-earned' : 'is-locked'}>
                      <span className="v12-stats__medal" aria-hidden="true">{item.earned_at ? <Sparkles /> : <LockKeyhole />}</span>
                      <div>
                        <strong>{localized(item.name, c.lang)}</strong>
                        <p>{localized(item.description, c.lang)}</p>
                        <p className="v12-stats__meta">{item.earned_at ? t.earnedOn(formatDay(item.earned_at, c.lang)) : t.notEarned} · <span className="v12-numeric">{t.reward(item.xp_reward)}</span></p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
          </Card>
          <Card padding="lg" aria-labelledby="v12-stats-skills">
            <h3 id="v12-stats-skills" className="v12-stats__h3">{t.skillXp}</h3>
            {g.skills.length === 0
              ? <p className="v12-profile__muted">{t.noSkills}</p>
              : <ul className="v12-stats__skills" role="list">{g.skills.map(skill => <li key={skill.skill_id}><span>{localized(skill.name, c.lang)}</span><span className="v12-numeric">{skill.skill_xp} XP</span></li>)}</ul>}
          </Card>
        </>
      )}
      <p className="v12-stats__home"><span>{t.questsOnHome}</span> <Button variant="ghost" size="sm" onClick={() => onNavigate('home')}>{t.openHome}</Button></p>
    </div>
  );
}

/* --------------------------------------------------------------- discover */

function PublicCard({ profile, c, t, onOpen }: { profile: PublicProfile; c: ProfileController; t: ProfileV12Copy; onOpen?: () => void }) {
  const name = profile.display_name || profile.username || t.engineer;
  return (
    <article className="v12-person">
      <div className="v12-person__head">
        <Avatar profile={profile} lang={c.lang} size="md" />
        <div className="v12-person__who">
          <h3>{name}</h3>
          {profile.username && <p className="v12-profile__handle">@{profile.username}</p>}
          <p className="v12-person__discipline">{profile.primary_discipline ? taxonomyLabel(profile.primary_discipline, c.lang) : '—'}</p>
        </div>
        {profile.available_for_projects && <Badge tone="success" size="sm">{t.available}</Badge>}
      </div>
      {profile.bio && <p className="v12-person__bio">{profile.bio}</p>}
      {profile.skills.length > 0 && <ul className="v12-person__skills" role="list">{profile.skills.slice(0, 5).map(skill => <li key={skill.id}>{taxonomyLabel(skill, c.lang)}</li>)}</ul>}
      {(profile.tools.length > 0 || profile.languages.length > 0) && (
        <p className="v12-person__meta">{[...profile.tools.slice(0, 3).map(tool => taxonomyLabel(tool, c.lang)), ...profile.languages.map(item => item.language_code.toUpperCase())].join(' · ')}</p>
      )}
      {onOpen && <Button variant="secondary" size="sm" onClick={onOpen} className="v12-person__open">{t.openProfile}</Button>}
    </article>
  );
}

function Discover({ c, t }: { c: ProfileController; t: ProfileV12Copy }) {
  const l = c.labels;
  const [searched, setSearched] = useState(false);
  const tax = c.taxonomies;
  const run = (cursor?: string) => { setSearched(true); c.runSearch(cursor); };
  return (
    <div className="v12-discover">
      <Card padding="lg">
        <form className="v12-discover__form" role="search" onSubmit={event => { event.preventDefault(); run(); }}>
          <Input className="v12-discover__query" label={l.search} value={c.filters.query} placeholder={c.lang === 'ru' ? 'Имя или username' : c.lang === 'kk' ? 'Аты немесе username' : 'Name or username'} onChange={event => { const query = event.target.value; c.setFilters(current => ({ ...current, query })); }} leadingIcon={<Search />} />
          <Select label={l.discipline} value={c.filters.discipline} onChange={event => { const discipline = event.target.value; c.setFilters(current => ({ ...current, discipline })); }} options={[{ value: '', label: t.anyDiscipline }, ...(tax?.disciplines ?? []).map(item => ({ value: item.id, label: taxonomyLabel(item, c.lang) }))]} />
          <Select label={l.skills} value={c.filters.skill} onChange={event => { const skill = event.target.value; c.setFilters(current => ({ ...current, skill })); }} options={[{ value: '', label: t.anySkill }, ...(tax?.skills ?? []).map(item => ({ value: item.id, label: taxonomyLabel(item, c.lang) }))]} />
          <div className="v12-discover__submit">
            <Checkbox label={l.availableOnly} checked={c.filters.available} onChange={event => { const available = event.target.checked; c.setFilters(current => ({ ...current, available })); }} />
            <Button type="submit" variant="primary" leadingIcon={<Search />} loading={c.searching} disabled={c.searching}>{c.copy.search}</Button>
          </div>
        </form>
      </Card>

      {c.selectedPublic && (
        <Card padding="lg" tone="accent" className="v12-discover__selected" aria-label={c.selectedPublic.display_name || c.selectedPublic.username || t.engineer}>
          <IconButton className="v12-discover__close" label={t.closeProfile} icon={<X />} variant="ghost" onClick={c.closePublic} />
          <PublicCard profile={c.selectedPublic} c={c} t={t} />
        </Card>
      )}

      {c.searching && c.searchResults.length === 0
        ? <SkeletonList rows={3} label={c.copy.search} />
        : c.searchResults.length === 0
          ? <EmptyState compact icon={<UsersRound />} title={searched ? c.copy.noResults : t.searchStart} description={t.searchHint} />
          : (
            <>
              <p className="v12-profile__muted v12-numeric" role="status">{t.results(c.searchResults.length)}</p>
              <ul className="v12-discover__results" role="list">
                {c.searchResults.map(result => <li key={result.id}><PublicCard profile={result} c={c} t={t} onOpen={() => c.openPublicProfile(result.id)} /></li>)}
              </ul>
            </>
          )}
      {c.nextCursor && <Button variant="secondary" className="v12-discover__more" loading={c.searching} disabled={c.searching} onClick={() => run(c.nextCursor!)}>{c.copy.loadMore}</Button>}
    </div>
  );
}
