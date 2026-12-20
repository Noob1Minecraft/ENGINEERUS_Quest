import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight, Bell, Bookmark, BookOpen, Bot, Check, ClipboardCopy, Copy, FileText, Flag, Flame, FolderKanban, FolderOpen,
  Home, Layers, LayoutGrid, LayoutList, Menu as MenuIcon, MessageSquare, Moon, MoreHorizontal, Pencil, Search, Settings,
  ShieldCheck, Sparkles, Sun, Trash2, Trophy, Upload, Zap, Download, GanttChart, Library, GraduationCap,
} from 'lucide-react';
import {
  Alert, Badge, BrandLogo, BrandMark, Breadcrumbs, Button, Card, Checkbox, Dialog, DropdownMenu, EmptyState, ErrorState,
  IconButton, Input, Kbd, List, ListRow, LoadingState, NavItem, NavSection, PageHeader, Panel, ProgressBar, ProgressRing,
  SegmentedControl, Select, Sheet, SkeletonList, StatTile, StatusIndicator, StepProgress, Switch, TabBar, TabPanel, Tabs,
  Textarea, ThemeRoot, ToastProvider, Tooltip, useToast, Formula, type V12Theme,
} from '../ui';
import { LANGUAGE_SAMPLES, SHOWCASE_COPY, type ShowcaseCopy, type ShowcaseLanguage } from './showcaseCopy';
import { BeamProblemDiagram, LearningSection } from './LearningSection';

export type ShowcaseProps = {
  theme: V12Theme;
  lang: ShowcaseLanguage;
  onThemeChange: (theme: V12Theme) => void;
  onLangChange: (lang: ShowcaseLanguage) => void;
};

const SECTION_IDS = ['foundations', 'navigation', 'surfaces', 'forms', 'overlays', 'states', 'progress', 'learning', 'themes'] as const;
type SectionId = (typeof SECTION_IDS)[number];

const SECTION_ICONS: Record<SectionId, React.ReactNode> = {
  foundations: <Layers />, navigation: <MenuIcon />, surfaces: <LayoutGrid />, forms: <Pencil />,
  overlays: <Copy />, states: <Bell />, progress: <GanttChart />, learning: <GraduationCap />, themes: <Sun />,
};

export function Showcase(props: ShowcaseProps) {
  const copy = SHOWCASE_COPY[props.lang];
  return (
    <ThemeRoot theme={props.theme} lang={props.lang} className="sc-app">
      <ToastProvider regionLabel={copy.overlays.notifications} dismissLabel={copy.overlays.dismiss}>
        <ShowcaseBody {...props} copy={copy} />
      </ToastProvider>
    </ThemeRoot>
  );
}

function ShowcaseBody({ theme, lang, onThemeChange, onLangChange, copy }: ShowcaseProps & { copy: ShowcaseCopy }) {
  const active = useActiveSection();
  return (
    <>
      <a className="sc-skip" href="#sc-main">{copy.skip}</a>
      <header className="sc-topbar">
        <BrandMark subtitle={copy.product} />
        <Badge tone="accent" variant="outline" className="sc-topbar__version">{copy.version}</Badge>
        <div className="sc-topbar__spacer" />
        <SegmentedControl
          size="sm"
          label={copy.languageLabel}
          value={lang}
          onValueChange={value => onLangChange(value as ShowcaseLanguage)}
          options={[
            { value: 'ru', label: 'RU', ariaLabel: 'Русский' },
            { value: 'kk', label: 'KK', ariaLabel: 'Қазақша' },
            { value: 'en', label: 'EN', ariaLabel: 'English' },
          ]}
        />
        <Tooltip content={theme === 'dark' ? copy.themeLight : copy.themeDark} side="bottom" align="end">
          <IconButton
            variant="secondary"
            label={theme === 'dark' ? copy.themeLight : copy.themeDark}
            icon={theme === 'dark' ? <Sun /> : <Moon />}
            onClick={() => onThemeChange(theme === 'dark' ? 'light' : 'dark')}
          />
        </Tooltip>
      </header>

      <nav className="sc-toc" aria-label={copy.sectionsLabel}>
        <NavSection title={copy.product}>
          {SECTION_IDS.map((id, index) => (
            <NavItem
              key={id}
              href={`#${id}`}
              label={`${String(index + 1).padStart(2, '0')}  ${copy.sections[id]}`}
              icon={SECTION_ICONS[id]}
              active={active === id}
            />
          ))}
        </NavSection>
      </nav>

      <main id="sc-main" tabIndex={-1} className="sc-main">
        <Intro copy={copy} />
        <FoundationsSection copy={copy} />
        <NavigationSection copy={copy} />
        <SurfacesSection copy={copy} />
        <FormsSection copy={copy} />
        <OverlaysSection copy={copy} lang={lang} onLangChange={onLangChange} />
        <StatesSection copy={copy} />
        <ProgressSection copy={copy} />
        <LearningSection copy={copy} sectionIndex={8} Section={Section} />
        <ThemesSection copy={copy} />
        <footer className="sc-footer"><BrandMark size="sm" showName={false} /><span>{copy.footer}</span></footer>
      </main>
    </>
  );
}

/** Highlights the table-of-contents entry for the section nearest the top. */
function useActiveSection(): SectionId {
  const [active, setActive] = useState<SectionId>('foundations');
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    const visible = new Map<string, number>();
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) visible.set(entry.target.id, entry.isIntersecting ? entry.boundingClientRect.top : Infinity);
      const best = SECTION_IDS.map(id => [id, visible.get(id) ?? Infinity] as const).filter(([, top]) => top !== Infinity).sort((a, b) => a[1] - b[1])[0];
      if (best) setActive(best[0]);
    }, { rootMargin: '-72px 0px -55% 0px' });
    SECTION_IDS.forEach(id => { const element = document.getElementById(id); if (element) observer.observe(element); });
    return () => observer.disconnect();
  }, []);
  return active;
}

function Section({ id, index, title, hint, children }: { id: SectionId; index: number; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="sc-section" aria-labelledby={`${id}-heading`}>
      <header className="sc-section__header">
        <span className="sc-section__index v12-mono" aria-hidden="true">{String(index).padStart(2, '0')}</span>
        <div>
          <h2 id={`${id}-heading`} className="v12-title-2">{title}</h2>
          {hint && <p className="sc-section__hint">{hint}</p>}
        </div>
      </header>
      {children}
    </section>
  );
}

function Subsection({ title, hint, children, className }: { title: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`sc-sub ${className ?? ''}`}>
      <div className="sc-sub__header">
        <h3 className="v12-title-3">{title}</h3>
        {hint && <p className="sc-sub__hint">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ intro */
function Intro({ copy }: { copy: ShowcaseCopy }) {
  return (
    <div className="sc-intro">
      <div className="sc-intro__art v12-blueprint" aria-hidden="true">
        <BeamProblemDiagram copy={copy} compact />
      </div>
      <div className="sc-intro__text">
        <p className="v12-overline">{copy.version}</p>
        <h1 className="v12-display">{copy.intro.title}</h1>
        <p className="sc-intro__lead v12-body-lg">{copy.intro.lead}</p>
        <ul className="sc-intro__principles" role="list">
          <li><span className="sc-dot sc-dot--accent" aria-hidden="true" />{copy.intro.principles[0]}</li>
          <li><span className="sc-dot sc-dot--reward" aria-hidden="true" />{copy.intro.principles[1]}</li>
          <li><span className="sc-dot sc-dot--ai" aria-hidden="true" />{copy.intro.principles[2]}</li>
        </ul>
      </div>
      <Alert tone="info" className="sc-intro__notice">{copy.demoNotice}</Alert>
    </div>
  );
}

/* ------------------------------------------------------------ foundations */
const COLOR_GROUPS: Array<{ key: keyof ShowcaseCopy['foundations']['groups']; tokens: string[] }> = [
  { key: 'surface', tokens: ['canvas', 'surface', 'surface-raised', 'surface-sunken', 'border', 'border-strong'] },
  { key: 'text', tokens: ['text', 'text-secondary', 'text-tertiary', 'control-border'] },
  { key: 'accent', tokens: ['accent', 'accent-hover', 'accent-text', 'accent-subtle'] },
  { key: 'reward', tokens: ['reward', 'reward-solid', 'reward-subtle', 'reward-border'] },
  { key: 'ai', tokens: ['ai', 'ai-solid', 'ai-subtle', 'ai-border'] },
  { key: 'status', tokens: ['success', 'warning', 'danger', 'focus'] },
];

function Swatch({ token }: { token: string }) {
  const [value, setValue] = useState('');
  const ref = React.useRef<HTMLDivElement>(null);
  useEffect(() => {
    // Shows the live computed value, so the catalogue can never drift from tokens.css.
    const element = ref.current;
    if (element) setValue(getComputedStyle(element).getPropertyValue(`--v12-${token}`).trim().toUpperCase());
  });
  return (
    <div className="sc-swatch" ref={ref}>
      <span className="sc-swatch__chip" style={{ background: `var(--v12-${token})` }} aria-hidden="true" />
      <span className="sc-swatch__name v12-mono">{token}</span>
      <span className="sc-swatch__value v12-mono">{value}</span>
    </div>
  );
}

function FoundationsSection({ copy }: { copy: ShowcaseCopy }) {
  const t = copy.typeSamples;
  const typeRows: Array<[string, string, string]> = [
    ['v12-display', 'Display · 32/40', t.display],
    ['v12-title-1', 'Title 1 · 24/32', t.title1],
    ['v12-title-2', 'Title 2 · 20/28', t.title2],
    ['v12-title-3', 'Title 3 · 16/24', t.title3],
    ['v12-body-lg', 'Body L · 16/26', t.bodyLg],
    ['v12-body', 'Body · 14/22', t.body],
    ['v12-label', 'Label · 13/20', t.label],
    ['v12-caption', 'Caption · 12/16', t.caption],
    ['v12-overline', 'Overline · 11/16', t.overline],
  ];
  return (
    <Section id="foundations" index={1} title={copy.sections.foundations}>
      <Subsection title={copy.foundations.colors} hint={copy.foundations.colorsHint}>
        <div className="sc-color-grid">
          {COLOR_GROUPS.map(group => (
            <div key={group.key} className="sc-color-group">
              <p className="v12-overline">{copy.foundations.groups[group.key]}</p>
              {group.tokens.map(token => <Swatch key={token} token={token} />)}
            </div>
          ))}
        </div>
      </Subsection>

      <Subsection title={copy.foundations.type} hint={copy.foundations.typeHint}>
        <Card padding="none">
          <dl className="sc-type-list">
            {typeRows.map(([className, meta, sample]) => (
              <div key={className} className="sc-type-row">
                <dt className="sc-type-row__meta v12-mono">{meta}</dt>
                <dd className={className}>{sample}</dd>
              </div>
            ))}
            <div className="sc-type-row">
              <dt className="sc-type-row__meta v12-mono">Numeric · tabular</dt>
              <dd className="sc-numbers"><Formula>R<sub>A</sub> = 7.50 {copy.units.force} · ΣF<sub>x</sub> = 0 · M<sub>max</sub> = 11.25 {copy.units.force}·{copy.units.length} · 10<sup>3</sup> · 1 240 XP</Formula></dd>
            </div>
          </dl>
        </Card>
      </Subsection>

      <div className="sc-two-col">
        <Subsection title={copy.foundations.spacing}>
          <Card>
            <div className="sc-spacing">
              {[4, 8, 12, 16, 24, 32, 48].map(size => (
                <div key={size} className="sc-spacing__row">
                  <span className="v12-mono sc-spacing__label">{size}</span>
                  <span className="sc-spacing__bar" style={{ width: size * 3 }} />
                </div>
              ))}
            </div>
            <div className="sc-radii">
              {[['xs', 4], ['sm', 6], ['md', 8], ['lg', 12], ['xl', 16]].map(([name, size]) => (
                <div key={name} className="sc-radius" style={{ borderRadius: `var(--v12-radius-${name})` }}>
                  <span className="v12-mono">{size}</span>
                </div>
              ))}
            </div>
            <div className="sc-elevation">
              {['xs', 'sm', 'md', 'lg'].map(level => (
                <div key={level} className="sc-elevation__item" style={{ boxShadow: `var(--v12-shadow-${level})` }}>
                  <span className="v12-mono">{level}</span>
                </div>
              ))}
            </div>
          </Card>
        </Subsection>
        <div className="sc-stack">
          <Subsection title={copy.foundations.motion} hint={copy.foundations.motionHint}>
            <Card>
              <dl className="sc-token-table">
                {[['instant', '80ms'], ['fast', '140ms'], ['base', '200ms'], ['slow', '320ms']].map(([name, value]) => (
                  <div key={name}><dt className="v12-mono">duration-{name}</dt><dd className="v12-mono">{value}</dd></div>
                ))}
                <div><dt className="v12-mono">ease-out</dt><dd className="v12-mono">0.2, 0.8, 0.2, 1</dd></div>
              </dl>
            </Card>
          </Subsection>
          <Subsection title={copy.foundations.brand} hint={copy.foundations.brandHint}>
            <Card className="sc-brand">
              <BrandLogo size={88} />
              <div className="sc-brand__marks">
                <BrandMark subtitle="Learning platform" />
                <BrandMark size="sm" />
              </div>
            </Card>
          </Subsection>
        </div>
      </div>
    </Section>
  );
}

/* ------------------------------------------------------------- navigation */
function NavigationSection({ copy }: { copy: ShowcaseCopy }) {
  const n = copy.nav;
  const [tab, setTab] = useState('problem');
  const [view, setView] = useState('list');
  const [sideActive, setSideActive] = useState(3);
  const [mobileTab, setMobileTab] = useState('home');
  const tabIds = ['problem', 'attempts', 'materials'];
  const navIcons = [<Home />, <Flag />, <BookOpen />, <Bot />, <FileText />, <FolderKanban />, <MessageSquare />];
  return (
    <Section id="navigation" index={2} title={copy.sections.navigation}>
      <Card padding="lg">
        <PageHeader
          breadcrumbs={<Breadcrumbs label={n.breadcrumbLabel} items={n.breadcrumbs.map((label, index) => ({ label, onClick: index < 2 ? () => undefined : undefined }))} />}
          headingLevel={3}
          eyebrow={n.pageEyebrow}
          title={n.pageTitle}
          description={n.pageDescription}
          meta={<><Badge tone="accent">{copy.surfaces.badgeLabels.accent}</Badge><StatusIndicator status="active">{copy.surfaces.statuses.active}</StatusIndicator></>}
          actions={<><Button variant="secondary" leadingIcon={<Bot />}>{n.discuss}</Button><Button variant="primary" trailingIcon={<ArrowRight />}>{n.continue}</Button></>}
        >
          <Tabs
            id="sc-lesson"
            label={n.tabsLabel}
            value={tab}
            onValueChange={setTab}
            items={tabIds.map((id, index) => ({ id, label: n.tabs[index], count: index === 1 ? 2 : undefined }))}
          />
        </PageHeader>
        {tabIds.map((id, index) => (
          <TabPanel key={id} tabsId="sc-lesson" item={id} value={tab} className="sc-tab-panel">
            <p className="v12-body-lg">{n.tabPanels[index]}</p>
          </TabPanel>
        ))}
      </Card>

      <div className="sc-nav-demo">
        <Subsection title={n.sidebar}>
          <div className="sc-sidebar-mock">
            <BrandMark size="sm" />
            <button type="button" className="sc-command">
              <Search aria-hidden="true" />
              <span>{n.command}</span>
              <Kbd>Ctrl K</Kbd>
            </button>
            {[[0, 3], [3, 5], [5, 7]].map(([start, end], group) => (
              <NavSection key={group} title={n.groups[group]}>
                {n.items.slice(start, end).map((label, offset) => {
                  const index = start + offset;
                  return (
                    <NavItem
                      key={label}
                      label={label}
                      icon={navIcons[index]}
                      active={sideActive === index}
                      onClick={() => setSideActive(index)}
                      badge={index === 6 ? <Badge size="sm" tone="accent" variant="solid">3</Badge> : index === 1 ? <Badge size="sm" tone="reward">{n.newBadge}</Badge> : undefined}
                    />
                  );
                })}
              </NavSection>
            ))}
          </div>
        </Subsection>
        <div className="sc-stack">
          <Subsection title={n.mobile}>
            <div className="sc-phone">
              <div className="sc-phone__screen">
                <div className="sc-phone__content">
                  <p className="v12-overline">{n.pageEyebrow}</p>
                  <p className="v12-title-3">{n.pageTitle}</p>
                  <ProgressBar label={copy.progress.lesson} valueText={copy.progress.lessonValue} value={2} max={4} size="sm" />
                </div>
                <TabBar
                  label={n.mobile}
                  value={mobileTab}
                  onValueChange={setMobileTab}
                  items={[
                    { id: 'home', label: n.mobileItems[0], icon: <Home /> },
                    { id: 'quests', label: n.mobileItems[1], icon: <Flag /> },
                    { id: 'tutor', label: n.mobileItems[2], icon: <Bot /> },
                    { id: 'more', label: n.mobileItems[3], icon: <MenuIcon /> },
                  ]}
                />
              </div>
            </div>
          </Subsection>
          <Subsection title={n.segmentedLabel}>
            <SegmentedControl
              label={n.segmentedLabel}
              value={view}
              onValueChange={setView}
              options={[
                { value: 'list', label: n.segmented[0], icon: <LayoutList /> },
                { value: 'board', label: n.segmented[1], icon: <LayoutGrid /> },
                { value: 'timeline', label: n.segmented[2], icon: <GanttChart /> },
              ]}
            />
          </Subsection>
        </div>
      </div>
    </Section>
  );
}

/* --------------------------------------------------------------- surfaces */
function SurfacesSection({ copy }: { copy: ShowcaseCopy }) {
  const s = copy.surfaces;
  const rowIcons = [<Layers />, <ShieldCheck />, <FileText />];
  return (
    <Section id="surfaces" index={3} title={copy.sections.surfaces}>
      <div className="sc-stats">
        <StatTile label={s.stats.xp} value="1 240" unit="XP" tone="reward" icon={<Zap />} delta={{ value: '+120', direction: 'up', label: s.stats.thisWeek }}>
          <ProgressBar label={s.nextLevel} value={640} max={1000} tone="reward" size="sm" showLabel={false} />
        </StatTile>
        <StatTile label={s.stats.level} value="4" tone="accent" icon={<Trophy />} footnote={`360 XP ${s.nextLevel}`} />
        <StatTile label={s.stats.streak} value="6" unit={s.stats.days} tone="reward" icon={<Flame />} delta={{ value: '+2', direction: 'up', label: s.stats.thisWeek }} />
        <StatTile label={s.stats.quests} value="3" unit="/ 5" tone="success" icon={<Check />} />
      </div>

      <div className="sc-surface-grid">
        <Card padding="lg" tone="ai" elevation="raised" className="sc-current">
          <div className="sc-current__top">
            <Badge tone="ai" icon={<Sparkles />}>{s.currentModule}</Badge>
            <span className="v12-caption">{copy.typeSamples.caption}</span>
          </div>
          <h3 className="v12-title-2">{s.currentTitle}</h3>
          <StepProgress
            label={copy.progress.stepsLabel}
            steps={copy.progress.stepList.map((step, index) => ({ id: String(index), label: step.label }))}
            current={1}
            statusLabels={copy.progress.status}
          />
          <div className="sc-current__task">
            <p className="v12-label">{s.currentStep}</p>
            <p className="v12-text-secondary">{s.currentBody}</p>
          </div>
          <div className="sc-current__actions">
            <Button variant="primary" size="lg" trailingIcon={<ArrowRight />}>{s.resume}</Button>
            <Button variant="ghost" size="lg" leadingIcon={<Bot />}>{copy.nav.discuss}</Button>
          </div>
        </Card>

        <Panel
          id="sc-recent"
          title={s.recent}
          description={s.recentDescription}
          actions={<Button variant="ghost" size="sm" trailingIcon={<ArrowRight />}>{s.viewAll}</Button>}
          flush
        >
          <List>
            {s.rows.map((row, index) => (
              <ListRow key={row.title} as="button" onClick={() => undefined} leading={rowIcons[index]} title={row.title} description={row.description} meta={row.meta} />
            ))}
          </List>
        </Panel>
      </div>

      <div className="sc-quest-row">
        <Card interactive tone="reward">
          <div className="sc-quest">
            <div className="sc-quest__top">
              <span className="v12-overline">{s.quest}</span>
              <Badge tone="reward" icon={<Zap />}>{s.questReward}</Badge>
            </div>
            <h3 className="v12-title-3">{s.questTitle}</h3>
            <p className="v12-text-secondary">{s.questBody}</p>
            <Button variant="secondary" size="sm" trailingIcon={<ArrowRight />}>{s.open}</Button>
          </div>
        </Card>
        <Card>
          <p className="v12-label sc-badges-title">{s.badges}</p>
          <div className="sc-badges">
            {(['neutral', 'accent', 'reward', 'ai', 'success', 'warning', 'danger'] as const).map(tone => (
              <Badge key={tone} tone={tone}>{s.badgeLabels[tone]}</Badge>
            ))}
          </div>
          <div className="sc-badges">
            {(['neutral', 'accent', 'reward', 'ai'] as const).map(tone => (
              <Badge key={tone} tone={tone} variant="outline">{s.badgeLabels[tone]}</Badge>
            ))}
            <Badge tone="accent" variant="solid">12</Badge>
          </div>
          <div className="sc-statuses">
            {(['neutral', 'active', 'processing', 'success', 'warning', 'error'] as const).map(status => (
              <StatusIndicator key={status} status={status}>{s.statuses[status]}</StatusIndicator>
            ))}
          </div>
        </Card>
      </div>
    </Section>
  );
}

/* ------------------------------------------------------------------ forms */
function FormsSection({ copy }: { copy: ShowcaseCopy }) {
  const f = copy.forms;
  const [checked, setChecked] = useState(true);
  const [hints, setHints] = useState(false);
  return (
    <Section id="forms" index={4} title={copy.sections.forms}>
      <div className="sc-two-col sc-two-col--wide">
        <Panel
          id="sc-form"
          title={f.title}
          description={f.description}
          footer={<><Button variant="ghost">{f.save}</Button><Button variant="primary" trailingIcon={<ArrowRight />}>{f.submit}</Button></>}
        >
          <form className="sc-form" onSubmit={event => event.preventDefault()} noValidate>
            <div className="sc-form__grid">
              <Input label={f.length} defaultValue="4" inputMode="decimal" suffix={copy.units.length} required />
              <Input label={f.load} defaultValue="12" inputMode="decimal" suffix={copy.units.force} required />
              <Input label={f.distance} defaultValue="5.5" inputMode="decimal" suffix={copy.units.length} error={f.distanceError} required />
              <Select label={f.method} placeholder={f.methodPlaceholder} defaultValue="eq" options={f.methods.map((label, index) => ({ value: ['eq', 'sections', 'work'][index], label }))} />
            </div>
            <Textarea label={f.notes} placeholder={f.notesPlaceholder} hint={f.notesHint} optionalLabel={f.optional} rows={3} />
            <Input label={f.search} placeholder={f.searchPlaceholder} leadingIcon={<Search />} type="search" optionalLabel={f.optional} />
            <div className="sc-choices">
              <Checkbox label={f.check} description={f.checkDescription} checked={checked} onChange={event => setChecked(event.target.checked)} />
              <Checkbox label={f.checkDisabled} description={f.checkDisabledDescription} disabled />
              <Switch label={f.switch} description={f.switchDescription} checked={hints} onChange={event => setHints(event.target.checked)} />
              <Switch label={f.switchDisabled} disabled />
            </div>
          </form>
        </Panel>

        <Subsection title={f.buttons}>
          <Card className="sc-buttons">
            <div className="sc-button-row">
              <Button variant="primary">{f.primary}</Button>
              <Button variant="secondary">{f.secondary}</Button>
              <Button variant="ghost">{f.ghost}</Button>
              <Button variant="danger" leadingIcon={<Trash2 />}>{f.danger}</Button>
            </div>
            <div className="sc-button-row">
              <Button variant="primary" size="sm">{f.primary}</Button>
              <Button variant="primary" size="md">{f.primary}</Button>
              <Button variant="primary" size="lg" trailingIcon={<ArrowRight />}>{f.primary}</Button>
            </div>
            <div className="sc-button-row">
              <Button variant="primary" loading>{f.loading}</Button>
              <Button variant="secondary" disabled>{f.disabled}</Button>
              <Button variant="primary" disabled>{f.disabled}</Button>
            </div>
            <div className="sc-button-row">
              <Tooltip content={f.iconLabels.more}><IconButton label={f.iconLabels.more} icon={<MoreHorizontal />} /></Tooltip>
              <Tooltip content={f.iconLabels.bookmark}><IconButton label={f.iconLabels.bookmark} icon={<Bookmark />} variant="secondary" /></Tooltip>
              <Tooltip content={f.iconLabels.copy}><IconButton label={f.iconLabels.copy} icon={<ClipboardCopy />} pressed /></Tooltip>
              <Tooltip content={f.iconLabels.settings}><IconButton label={f.iconLabels.settings} icon={<Settings />} size="sm" /></Tooltip>
            </div>
            <Button variant="primary" size="lg" fullWidth trailingIcon={<ArrowRight />}>{copy.nav.continue}</Button>
          </Card>
        </Subsection>
      </div>
    </Section>
  );
}

/* --------------------------------------------------------------- overlays */
function OverlaysSection({ copy, lang, onLangChange }: { copy: ShowcaseCopy; lang: ShowcaseLanguage; onLangChange: (lang: ShowcaseLanguage) => void }) {
  const o = copy.overlays;
  const [dialog, setDialog] = useState(false);
  const [sheet, setSheet] = useState(false);
  const toast = useToast();
  const materials = useMemo(() => copy.surfaces.rows, [copy]);
  return (
    <Section id="overlays" index={5} title={copy.sections.overlays}>
      <Card padding="lg">
        <div className="sc-overlay-row">
          <Button variant="secondary" leadingIcon={<Trash2 />} onClick={() => setDialog(true)}>{o.openDialog}</Button>
          <Button variant="secondary" leadingIcon={<FolderOpen />} onClick={() => setSheet(true)}>{o.openSheet}</Button>
          <DropdownMenu
            label={o.menuLabel}
            trigger={triggerProps => <Button {...triggerProps} variant="secondary" trailingIcon={<MoreHorizontal />}>{o.menu}</Button>}
            items={[
              { id: 'rename', label: o.menuItems.rename, icon: <Pencil />, shortcut: 'F2', onSelect: () => undefined },
              { id: 'duplicate', label: o.menuItems.duplicate, icon: <Copy />, onSelect: () => undefined },
              { id: 'export', label: o.menuItems.export, icon: <Download />, onSelect: () => undefined },
              { type: 'separator', id: 'sep1' },
              { type: 'label', id: 'lang', label: o.menuSection },
              { type: 'radio', id: 'ru', label: 'Русский', checked: lang === 'ru', onSelect: () => onLangChange('ru') },
              { type: 'radio', id: 'kk', label: 'Қазақша', checked: lang === 'kk', onSelect: () => onLangChange('kk') },
              { type: 'radio', id: 'en', label: 'English', checked: lang === 'en', onSelect: () => onLangChange('en') },
              { type: 'separator', id: 'sep2' },
              { id: 'delete', label: o.menuItems.delete, icon: <Trash2 />, danger: true, onSelect: () => setDialog(true) },
            ]}
          />
          <Tooltip content={o.tooltipText}>
            <Button variant="ghost" leadingIcon={<Bookmark />}>{o.tooltip}</Button>
          </Tooltip>
          <Button variant="secondary" leadingIcon={<Check />} onClick={() => toast.show({ tone: 'success', title: o.toastSaved, description: o.toastSavedBody, action: { label: o.toastUndo, onClick: () => undefined } })}>{o.toastSuccess}</Button>
          <Button variant="secondary" leadingIcon={<Sparkles />} onClick={() => toast.show({ tone: 'ai', title: o.toastHint, description: o.toastHintBody })}>{o.toastAi}</Button>
        </div>
      </Card>

      <Dialog
        open={dialog}
        onClose={() => setDialog(false)}
        title={o.dialogTitle}
        description={o.dialogDescription}
        closeLabel={o.close}
        size="sm"
        footer={<><Button variant="secondary" autoFocus onClick={() => setDialog(false)}>{o.cancel}</Button><Button variant="danger" leadingIcon={<Trash2 />} onClick={() => setDialog(false)}>{o.confirm}</Button></>}
      />

      <Sheet open={sheet} onClose={() => setSheet(false)} title={o.sheetTitle} description={o.sheetDescription} closeLabel={o.close}
        footer={<Button variant="primary" leadingIcon={<Upload />}>{copy.forms.save}</Button>}>
        <List>
          {materials.map(row => <ListRow key={row.title} as="button" onClick={() => undefined} leading={<Library />} title={row.title} description={row.description} meta={row.meta} />)}
        </List>
      </Sheet>
    </Section>
  );
}

/* ----------------------------------------------------------------- states */
function StatesSection({ copy }: { copy: ShowcaseCopy }) {
  const s = copy.states;
  return (
    <Section id="states" index={6} title={copy.sections.states}>
      <Subsection title={s.alerts}>
        <div className="sc-alerts">
          <Alert tone="info" title={s.info}>{s.infoBody}</Alert>
          <Alert tone="success" title={s.success}>{s.successBody}</Alert>
          <Alert tone="warning" title={s.warning}>{s.warningBody}</Alert>
          <Alert tone="danger" title={s.danger} action={<Button size="sm" variant="secondary">{s.retry}</Button>}>{s.dangerBody}</Alert>
          <Alert tone="ai" title={s.ai} onDismiss={() => undefined} dismissLabel={copy.overlays.dismiss}>{s.aiBody}</Alert>
        </div>
      </Subsection>
      <div className="sc-states-grid">
        <Card padding="none">
          <EmptyState icon={<Bookmark />} title={s.empty} description={s.emptyBody} actions={<Button variant="primary" leadingIcon={<Bot />}>{s.emptyAction}</Button>} />
        </Card>
        <div className="sc-stack">
          <Card padding="none"><LoadingState label={s.loading} description={s.loadingBody} /></Card>
          <Card padding="none"><SkeletonList label={s.skeleton} rows={3} /></Card>
          <ErrorState
            title={s.error}
            description={s.errorBody}
            live={false}
            action={<Button size="sm" variant="secondary">{s.retry}</Button>}
            details={{ summary: s.errorDetails, content: 'GET /api/chats?limit=20 · 503 Service Unavailable\nrequest-id: sample-0000' }}
          />
        </div>
      </div>
    </Section>
  );
}

/* --------------------------------------------------------------- progress */
function ProgressSection({ copy }: { copy: ShowcaseCopy }) {
  const p = copy.progress;
  const [step, setStep] = useState(1);
  const steps = p.stepList.map((item, index) => ({ id: String(index), label: item.label, description: item.description }));
  return (
    <Section id="progress" index={7} title={copy.sections.progress}>
      <div className="sc-two-col">
        <Subsection title={p.bars}>
          <Card className="sc-bars">
            <ProgressBar label={p.xp} valueText={p.xpValue} value={640} max={1000} tone="reward" />
            <ProgressBar label={p.lesson} valueText={p.lessonValue} value={2} max={4} />
            <ProgressBar label={p.upload} valueText={p.uploadValue} value={78} tone="success" />
            <ProgressBar label={p.tutor} tone="ai" />
          </Card>
        </Subsection>
        <Subsection title={p.rings}>
          <Card className="sc-rings">
            <div className="sc-ring-item">
              <ProgressRing value={3} max={5} label={p.ringQuests} valueText="3 / 5" tone="reward" size={88} strokeWidth={8}>
                <span className="sc-ring-value">3<small>/5</small></span>
              </ProgressRing>
              <span className="v12-label">{p.ringQuests}</span>
            </div>
            <div className="sc-ring-item">
              <ProgressRing value={42} label={p.ringLesson} valueText="42%" size={88} strokeWidth={8}>
                <span className="sc-ring-value">42<small>%</small></span>
              </ProgressRing>
              <span className="v12-label">{p.ringLesson}</span>
            </div>
            <div className="sc-ring-item">
              <ProgressRing value={2} max={3} label={copy.overlays.toastHint} valueText="2 / 3" tone="ai" size={88} strokeWidth={8}>
                <Sparkles className="sc-ring-icon" />
              </ProgressRing>
              <span className="v12-label">{copy.states.ai}</span>
            </div>
          </Card>
        </Subsection>
      </div>
      <Subsection title={p.steps}>
        <Card padding="lg" className="sc-steps-demo">
          <StepProgress label={p.stepsLabel} steps={steps} current={step} statusLabels={p.status} onStepSelect={setStep} />
          <div className="sc-steps-demo__controls">
            <Button variant="secondary" onClick={() => setStep(value => Math.max(0, value - 1))} disabled={step === 0}>{p.back}</Button>
            <Button variant="primary" trailingIcon={<ArrowRight />} onClick={() => setStep(value => Math.min(steps.length, value + 1))} disabled={step === steps.length}>{p.next}</Button>
          </div>
          <div className="sc-steps-vertical">
            <StepProgress label={p.stepsLabel} steps={steps} current={2} statusLabels={p.status} orientation="vertical" />
          </div>
        </Card>
      </Subsection>
    </Section>
  );
}

/* ------------------------------------------------------------------ themes */
function ThemePreviewCard({ copy, theme }: { copy: ShowcaseCopy; theme: V12Theme }) {
  return (
    <ThemeRoot theme={theme} as="section" className="sc-theme-preview">
      <p className="v12-overline">{theme === 'light' ? copy.themes.light : copy.themes.dark}</p>
      <Card elevation="raised">
        <div className="sc-mini">
          <div className="sc-mini__top">
            <Badge tone="ai" icon={<Sparkles />}>{copy.surfaces.currentModule}</Badge>
            <Badge tone="reward" icon={<Zap />}>{copy.surfaces.questReward}</Badge>
          </div>
          <p className="v12-title-3">{copy.surfaces.currentTitle}</p>
          <ProgressBar label={copy.progress.lesson} valueText={copy.progress.lessonValue} value={2} max={4} />
          <div className="sc-mini__actions">
            <Button variant="primary" trailingIcon={<ArrowRight />}>{copy.surfaces.resume}</Button>
            <Button variant="secondary">{copy.forms.save}</Button>
          </div>
        </div>
      </Card>
    </ThemeRoot>
  );
}

function ThemesSection({ copy }: { copy: ShowcaseCopy }) {
  return (
    <Section id="themes" index={9} title={copy.sections.themes} hint={copy.themes.hint}>
      <div className="sc-theme-pair">
        <ThemePreviewCard copy={copy} theme="light" />
        <ThemePreviewCard copy={copy} theme="dark" />
      </div>
      <Subsection title={copy.themes.languages} hint={copy.themes.languagesHint}>
        <div className="sc-languages">
          {LANGUAGE_SAMPLES.map(sample => (
            <Card key={sample.lang} lang={sample.lang}>
              <p className="v12-overline">{sample.name}</p>
              <p className="v12-title-3 sc-language-title">{sample.title}</p>
              <p className="v12-text-secondary">{sample.body}</p>
            </Card>
          ))}
        </div>
      </Subsection>
    </Section>
  );
}
