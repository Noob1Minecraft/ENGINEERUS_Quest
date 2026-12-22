import React, { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import {
  AlertCircle, ArrowRight, ChevronDown, ArrowUp, ArrowUpRight, Bookmark, BookmarkCheck, Bot, Check, ClipboardCheck, Copy, Cpu, Download, FileText,
  GraduationCap, History, Image as ImageIcon, Layers, Lightbulb, ListOrdered, Maximize2, MessageCircleQuestion, MessageSquare, Minimize2,
  MoreHorizontal, PanelLeftClose, PanelLeftOpen, Pencil, Plus, RotateCcw, Search, ShieldCheck, Sparkles, Trash2, User, Users, X,
} from 'lucide-react';
import type { TutorChromeProps } from '../../../components/applicationChrome';
import type { TutorController } from '../../../components/tutorController';
import type { ChatMessage, ChatSession, SavedNote } from '../../../types';
import {
  Alert, Badge, Button, Card, ChipGroup, Dialog, DropdownMenu, EmptyState, IconButton, Input, SegmentedControl, Spinner,
} from '../ui';
import { cx, rovingIndex } from '../ui/utils';
import { GUIDED_PHRASES, TUTOR_COPY, type TutorCopy } from './tutorCopy';
import { AttachmentPickerV12 } from './AttachmentPickerV12';
import { SAVED_NOTES_MAX_COUNT, SAVED_NOTES_RETENTION_MS } from '../../../utils/savedAiNotes';

const SAVED_NOTES_RETENTION_DAYS = Math.round(SAVED_NOTES_RETENTION_MS / 86_400_000);

const LOCALE = { ru: 'ru-RU', kk: 'kk-KZ', en: 'en-GB' } as const;
/** Server rows carry ISO timestamps; legacy optimistic rows carry a display string. */
function formatStamp(value: string, lang: keyof typeof LOCALE): string {
  if (!/^\d{4}-\d{2}-\d{2}T/.test(value)) return value;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const time = date.toLocaleTimeString(LOCALE[lang], { hour: '2-digit', minute: '2-digit' });
  if (date.toDateString() === new Date().toDateString()) return time;
  const day = lang === 'kk'
    ? `${date.getDate()} ${['қаң.', 'ақп.', 'нау.', 'сәу.', 'мам.', 'мау.', 'шіл.', 'там.', 'қыр.', 'қаз.', 'қар.', 'жел.'][date.getMonth()]}`
    : date.toLocaleDateString(LOCALE[lang], { day: 'numeric', month: 'short' });
  return `${day}, ${time}`;
}

/** Same icons and order as the original MODULE_CONFIG. */
const MODULE_ICON: Record<string, React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' }>> = {
  tutor: GraduationCap, material: Layers, patent: Cpu, engi_legal: ShieldCheck, engi_match: Users,
};

type Props = TutorChromeProps;

/**
 * V12 presentation of the AI Tutor. All state and handlers come from the
 * existing AIAssistantTab through `controller`; this component only renders.
 * Local state here is presentational (history panel visibility, sheets).
 */
export function TutorV12({ controller: c, onNavigate, onRequireAuth }: Props) {
  const t = TUTOR_COPY[c.lang];
  // The history column starts open only where it fits beside the conversation (>= 1280 px);
  // below that it starts collapsed and the toggle / sheet still open it.
  const [historyOpen, setHistoryOpen] = useState(() => typeof window === 'undefined' || typeof window.matchMedia !== 'function' || window.matchMedia('(min-width: 1280px)').matches);
  const [historySheet, setHistorySheet] = useState(false);
  const composerRef = useRef<HTMLTextAreaElement | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const deleting = useRef<{ id: string; index: number; wasActive: boolean } | null>(null);
  const confirmDelete = () => {
    const target = c.remove.target;
    if (target) deleting.current = { id: target.id, index: c.sessions.findIndex(session => session.id === target.id), wasActive: target.id === c.activeSessionId };
    c.remove.confirm();
  };
  // Focus after deleting a chat: the newly active chat (if the active one was deleted), otherwise the row
  // that took the deleted row's place; on phones with the history sheet closed, the conversation title.
  useEffect(() => {
    const pending = deleting.current;
    if (!pending) return;
    if (c.sessions.some(session => session.id === pending.id)) {
      if (!c.remove.target) deleting.current = null; // cancelled or failed: nothing to move
      return;
    }
    deleting.current = null;
    window.setTimeout(() => {
      const root = rootRef.current;
      if (!root) return;
      const visible = (element: Element | null) => Boolean(element && (element as HTMLElement).getClientRects().length);
      const list = [root.ownerDocument.querySelector('.v12-tutor__history-sheet .v12-history'), root.querySelector('.v12-tutor__history')].find(visible);
      const rows = list ? [...list.querySelectorAll<HTMLElement>('.v12-history__pick')] : [];
      const target = (list && pending.wasActive ? list.querySelector<HTMLElement>('.v12-history__pick[aria-current="true"]') : null)
        ?? rows[Math.min(pending.index, rows.length - 1)]
        ?? (c.sessions.length ? root.querySelector<HTMLElement>('.v12-convo-bar__name') : root.querySelector<HTMLElement>('.v12-convo-bar .v12-button--primary'));
      target?.focus();
    }, 0);
  }, [c.sessions, c.activeSessionId, c.remove.target]);
  const guest = !c.authenticatedUserId;
  // When the failed message is on screen it carries its own Retry; the alert then only explains.
  const inlineRetry = c.activeSubView === 'chat' && c.canRetry && c.messages.some(message => message.deliveryState === 'failed');
  const errorAlert = c.persistenceError ? (
    <Alert tone="danger" live className="v12-tutor__error" action={c.canRetry && !inlineRetry ? <Button size="sm" variant="secondary" leadingIcon={<RotateCcw />} disabled={c.loading} onClick={c.retry}>{t.retry}</Button> : undefined}>
      {c.persistenceError}
    </Alert>
  ) : null;

  return (
    <div ref={rootRef} className={cx('v12-root v12-tutor', c.isFullscreen && 'v12-tutor--fullscreen')}>
      <div className="v12-tutor__top">
      <header className="v12-tutor__head">
        <div className="v12-tutor__title">
          <p className="v12-tutor__eyebrow">{t.eyebrow}</p>
          <h1 className="v12-tutor__h1">{t.title}</h1>
        </div>
        <div className="v12-tutor__head-actions">
          <SegmentedControl
            size="sm"
            label={t.title}
            value={c.activeSubView}
            onValueChange={value => c.setActiveSubView(value as 'chat' | 'saved')}
            options={[
              // Short labels replace the long ones on narrow screens (only one is ever displayed).
              { value: 'chat', ariaLabel: t.chat, label: <><span className="v12-label-long">{t.chat}</span><span className="v12-label-short">{t.chatShort}</span></>, icon: <MessageSquare /> },
              { value: 'saved', ariaLabel: `${t.saved} · ${c.savedNotes.length}`, label: <><span className="v12-label-long">{t.saved}</span><span className="v12-label-short">{t.savedShort}</span><span className="v12-label-count"> · {c.savedNotes.length}</span></>, icon: <Bookmark /> },
            ]}
          />
          <IconButton
            variant="secondary"
            className="v12-tutor__fullscreen"
            label={c.isFullscreen ? t.exitFullscreen : t.fullscreen}
            icon={c.isFullscreen ? <Minimize2 /> : <Maximize2 />}
            pressed={c.isFullscreen}
            onClick={() => c.setIsFullscreen(!c.isFullscreen)}
          />
        </div>
      </header>

        {c.activeSubView === 'chat' && <ModuleSwitcher c={c} t={t} onNavigate={onNavigate} />}
      </div>

      {c.activeSubView === 'chat'
        ? (
          <>
            {guest && (
              <Alert tone="info" className="v12-tutor__guest" action={<Button size="sm" variant="secondary" onClick={onRequireAuth}>{t.signIn}</Button>}>
                <strong>{t.guestTitle}.</strong> {t.guestBody}
              </Alert>
            )}
            <div className={cx('v12-tutor__workspace', historyOpen && 'v12-tutor__workspace--history')}>
              {historyOpen && (
                <aside className="v12-tutor__history" aria-label={t.history}>
                  <HistoryList c={c} t={t} guest={guest} onPick={() => undefined} />
                </aside>
              )}
              <section className="v12-tutor__chat" aria-label={t.chat}>
                <ConversationBar c={c} t={t} historyOpen={historyOpen} onToggleHistory={() => setHistoryOpen(value => !value)} onOpenHistorySheet={() => setHistorySheet(true)} />
                <Transcript c={c} t={t} composerRef={composerRef} />
                {errorAlert}
                <Composer c={c} t={t} composerRef={composerRef} />
              </section>
            </div>
            <Dialog variant="sheet" className="v12-root v12-tutor__history-sheet" open={historySheet} onClose={() => setHistorySheet(false)} title={t.history} closeLabel={t.close}>
              {historySheet && <HistoryList c={c} t={t} guest={guest} onPick={() => setHistorySheet(false)} />}
            </Dialog>
          </>
        )
        : <>{errorAlert}<SavedView c={c} t={t} /></>}

      <Dialog
        className="v12-root"
        open={Boolean(c.rename.target)}
        onClose={c.closeManagement}
        title={t.renameTitle}
        closeLabel={t.close}
        size="sm"
        dismissOnBackdrop={false}
        footer={<><Button variant="secondary" onClick={c.closeManagement}>{t.cancel}</Button><Button variant="primary" loading={c.mutationPending} onClick={c.rename.submit}>{t.save}</Button></>}
      >
        <form onSubmit={event => { event.preventDefault(); c.rename.submit(); }}>
          <Input label={t.titleLabel} value={c.rename.title} maxLength={200} onChange={event => c.rename.setTitle(event.target.value)} data-autofocus />
        </form>
      </Dialog>
      <Dialog
        className="v12-root"
        open={Boolean(c.remove.target)}
        onClose={c.closeManagement}
        title={t.deleteTitle}
        description={t.deleteBody}
        closeLabel={t.close}
        size="sm"
        footer={<><Button variant="secondary" data-autofocus onClick={c.closeManagement}>{t.cancel}</Button><Button variant="danger" leadingIcon={<Trash2 />} loading={c.mutationPending} onClick={confirmDelete}>{t.confirmDelete}</Button></>}
      />
    </div>
  );
}

/* ---------------------------------------------------------- module switcher */
function ModuleSwitcher({ c, t, onNavigate }: { c: TutorController; t: TutorCopy; onNavigate: Props['onNavigate'] }) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const index = Math.max(0, c.modules.indexOf(c.selectedModule));
  // Keep the selected module visible in the scrollable mobile strip.
  useEffect(() => {
    const item = refs.current[index];
    const strip = item?.parentElement;
    if (!item || !strip || strip.scrollWidth <= strip.clientWidth) return;
    const left = item.offsetLeft - strip.offsetLeft;
    if (left < strip.scrollLeft || left + item.offsetWidth > strip.scrollLeft + strip.clientWidth) {
      strip.scrollTo({ left: Math.max(0, left - 12), behavior: 'smooth' });
    }
  }, [index]);
  const conversationModule = c.activeSession?.module;
  const info = c.moduleInfo(c.selectedModule);
  return (
    <div className="v12-modules">
      <div className="v12-modules__strip" role="radiogroup" aria-label={t.modulesLabel}>
        {c.modules.map((id, i) => {
          const Icon = MODULE_ICON[id] ?? GraduationCap;
          const module = c.moduleInfo(id);
          const checked = id === c.selectedModule;
          return (
            <button
              key={id}
              ref={element => { refs.current[i] = element; }}
              type="button"
              id={`v12-module-${id}`}
              role="radio"
              aria-checked={checked}
              tabIndex={checked ? 0 : -1}
              className="v12-module"
              onClick={() => c.selectModule(id)}
              onKeyDown={event => {
                const next = rovingIndex(event.key, i, c.modules.length);
                if (next === null) return;
                event.preventDefault();
                c.selectModule(c.modules[next]);
                refs.current[next]?.focus();
              }}
            >
              <span className="v12-module__icon" aria-hidden="true"><Icon /></span>
              <span className="v12-module__text">
                <span className="v12-module__label">{module.label}</span>
                <span className="v12-module__description">{module.description}</span>
              </span>
              {checked && <Check className="v12-module__check" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
      <p className="v12-modules__note" aria-live="polite">
        <span className="v12-modules__current">{info.label} · {info.description}.</span>{' '}
        {conversationModule && conversationModule !== c.selectedModule && <span>{t.nextMessageIn(info.label)}</span>}
        {c.selectedModule === 'engi_match' && (
          <button type="button" className="v12-modules__link" onClick={() => onNavigate('engimatch')}>{t.openEngiMatch}<ArrowRight aria-hidden="true" /></button>
        )}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ history */
function HistoryList({ c, t, guest, onPick }: { c: TutorController; t: TutorCopy; guest: boolean; onPick: () => void }) {
  return (
    <div className="v12-history">
      <div className="v12-history__head">
        <p className="v12-history__title"><History aria-hidden="true" />{t.historyCount(c.sessions.length)}</p>
        {!guest && <IconButton size="sm" variant="secondary" label={t.newChat} icon={<Plus />} onClick={() => { void c.createChat(); onPick(); }} />}
      </div>
      {guest
        ? <p className="v12-history__empty">{t.guestHistory}</p>
        : (
          <ul className="v12-history__list" role="list">
            {c.sessions.map(session => (
              <li key={session.id}>
                <HistoryRow c={c} t={t} session={session} onPick={onPick} />
              </li>
            ))}
          </ul>
        )}
      {c.hasOlderSessions && (
        <Button size="sm" variant="ghost" fullWidth loading={c.loadingOlderSessions} onClick={() => void c.loadOlderSessions()}>
          {c.loadingOlderSessions ? t.loadingOlder : t.loadOlderChats}
        </Button>
      )}
    </div>
  );
}

function HistoryRow({ c, t, session, onPick }: { c: TutorController; t: TutorCopy; session: ChatSession; onPick: () => void }) {
  const selected = session.id === c.activeSessionId;
  const Icon = MODULE_ICON[session.module] ?? GraduationCap;
  const title = c.translateSessionTitle(session.title);
  return (
    <div className={cx('v12-history__row', selected && 'v12-history__row--selected')}>
      <button type="button" className="v12-history__pick" aria-current={selected ? 'true' : undefined} onClick={() => { c.selectSession(session); onPick(); }}>
        <span className="v12-history__icon" aria-hidden="true"><Icon /></span>
        <span className="v12-history__text">
          <span className="v12-history__name">{title}</span>
          <span className="v12-history__module">{c.moduleInfo(session.module).label}</span>
        </span>
      </button>
      <DropdownMenu
        align="end"
        label={t.manage(title)}
        trigger={props => <button {...props} type="button" className="v12-history__menu" aria-label={t.manage(title)}><MoreHorizontal aria-hidden="true" /></button>}
        items={[
          { id: 'rename', label: t.rename, icon: <Pencil />, onSelect: () => c.rename.open(session) },
          { id: 'delete', label: t.remove, icon: <Trash2 />, danger: true, onSelect: () => c.remove.open(session) },
        ]}
      />
    </div>
  );
}

/* --------------------------------------------------------- conversation bar */
function ConversationBar({ c, t, historyOpen, onToggleHistory, onOpenHistorySheet }: { c: TutorController; t: TutorCopy; historyOpen: boolean; onToggleHistory: () => void; onOpenHistorySheet: () => void }) {
  const session = c.activeSession;
  return (
    <div className="v12-convo-bar">
      <IconButton
        className="v12-convo-bar__toggle"
        label={historyOpen ? t.hideHistory : t.showHistory}
        icon={historyOpen ? <PanelLeftClose /> : <PanelLeftOpen />}
        pressed={historyOpen}
        onClick={onToggleHistory}
      />
      <Button className="v12-convo-bar__sheet" variant="secondary" size="sm" leadingIcon={<History />} onClick={onOpenHistorySheet} aria-haspopup="dialog">
        {c.sessions.length}
      </Button>
      <div className="v12-convo-bar__title">
        <h2 className="v12-convo-bar__name" tabIndex={-1}>{session ? c.translateSessionTitle(session.title) : t.untitledSession}</h2>
        {session && <p className="v12-convo-bar__module"><span className="v12-visually-hidden">{t.conversationModule}: </span>{c.moduleInfo(session.module).label}</p>}
      </div>
      {c.authenticatedUserId && <Button variant="primary" size="sm" leadingIcon={<Plus />} onClick={() => void c.createChat()}>{t.newChat}</Button>}
    </div>
  );
}

/* --------------------------------------------------------------- transcript */

/** Calendar day of an ISO timestamp, or null for display-string timestamps (optimistic rows). */
function dayKey(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T/.test(value)) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toDateString();
}

function formatDay(key: string, lang: keyof typeof LOCALE, today: string): string {
  const date = new Date(key);
  if (key === new Date().toDateString()) return today;
  if (lang === 'kk') return `${date.getDate()} ${['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым', 'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан'][date.getMonth()]}`;
  return date.toLocaleDateString(LOCALE[lang], { day: 'numeric', month: 'long' });
}

type TranscriptItem =
  | { kind: 'day'; key: string; label: string }
  | { kind: 'module'; key: string; module: string }
  | { kind: 'message'; key: string; message: ChatMessage };

/**
 * Presentation-only grouping of the existing message list: a day divider when the
 * calendar day changes and a module divider when a message belongs to a different
 * module than the one before it (messages carry their module; nothing is inferred).
 */
export function buildTranscript(messages: readonly ChatMessage[], lang: keyof typeof LOCALE, today: string): TranscriptItem[] {
  const items: TranscriptItem[] = [];
  let lastDay: string | null = null;
  let lastModule: string | null = null;
  for (const message of messages) {
    const day = dayKey(message.timestamp);
    if (day && day !== lastDay) {
      items.push({ kind: 'day', key: `day-${day}-${message.id}`, label: formatDay(day, lang, today) });
      lastDay = day;
    }
    if (lastModule !== null && message.module !== lastModule) items.push({ kind: 'module', key: `module-${message.id}`, module: message.module });
    lastModule = message.module;
    items.push({ kind: 'message', key: message.id, message });
  }
  return items;
}

/** Guided follow-ups apply only to a TUTOR AI conversation whose last message is a completed reply. */
export function guidedFollowUpsAvailable(c: Pick<TutorController, 'messages' | 'loading' | 'selectedModule' | 'activeSession'>): boolean {
  const last = c.messages[c.messages.length - 1];
  return !c.loading && c.selectedModule === 'tutor' && (c.activeSession?.module ?? 'tutor') === 'tutor'
    && Boolean(last) && last.sender === 'ai' && last.module === 'tutor' && !last.transient && last.id !== 'welcome-msg'
    && c.messages.some(message => message.sender === 'user');
}

function Transcript({ c, t, composerRef }: { c: TutorController; t: TutorCopy; composerRef: React.RefObject<HTMLTextAreaElement | null> }) {
  const module = c.moduleInfo(c.selectedModule);
  const ModuleIcon = MODULE_ICON[c.selectedModule] ?? GraduationCap;
  const showWelcome = c.messages.length <= 1 && !c.loadingMessages;
  const items = buildTranscript(c.messages, c.lang, t.today);
  const failedId = c.canRetry ? [...c.messages].reverse().find(message => message.deliveryState === 'failed')?.id : undefined;
  return (
    <div ref={c.transcriptRef} className="v12-transcript" aria-busy={c.loading || c.loadingMessages || undefined}>
      <div className="v12-transcript__inner">
        {c.hasOlderMessages && (
          <div className="v12-transcript__older">
            <Button size="sm" variant="secondary" loading={c.loadingMessages} onClick={() => void c.loadOlderMessages()}>{c.loadingMessages ? t.loadingOlder : t.loadOlderMessages}</Button>
          </div>
        )}
        {c.loadingMessages && c.messages.length === 0 && (
          <div className="v12-transcript__skeleton" role="status" aria-label={t.loadingMessages}>
            <span className="v12-skel v12-skel--user" /><span className="v12-skel v12-skel--ai" /><span className="v12-skel v12-skel--ai v12-skel--short" />
          </div>
        )}
        {showWelcome && (
          <div className="v12-welcome">
            <span className="v12-welcome__icon" aria-hidden="true"><ModuleIcon /></span>
            <p className="v12-welcome__module">{module.label} · {module.description}</p>
            <h2 className="v12-welcome__title">{t.welcomeTitle}</h2>
            <p className="v12-welcome__body">{c.selectedModule === 'tutor' ? t.welcomeBody : t.welcomeModule(module.label)}</p>
            {c.presets.length > 0 && (
              <div className="v12-presets">
                <p className="v12-presets__label" id="v12-presets-label">{t.suggestions(module.label)}</p>
                <ul className="v12-presets__list" role="list" aria-labelledby="v12-presets-label">
                  {c.presets.map(preset => (
                    <li key={preset}>
                      <button type="button" className="v12-preset" disabled={c.loading} onClick={() => { c.setPromptText(preset); c.send(preset); }}>
                        <span className="v12-preset__icon" aria-hidden="true"><ModuleIcon /></span>
                        <span className="v12-preset__text">{preset}</span>
                        <ArrowUpRight className="v12-preset__go" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
        <ol className="v12-messages" role="list" aria-label={t.transcriptLabel}>
          {items.map(item => item.kind === 'day'
            ? <li key={item.key} className="v12-divider v12-divider--day"><span>{item.label}</span></li>
            : item.kind === 'module'
              ? <li key={item.key} className="v12-divider v12-divider--module"><span><ModuleGlyph id={item.module} />{t.moduleDivider(c.moduleInfo(item.module).label)}</span></li>
              : <li key={item.key}><Message c={c} t={t} message={item.message} canRetry={item.message.id === failedId} /></li>)}
        </ol>
        {c.loading && (
          <div className="v12-thinking" role="status">
            <span className="v12-msg__avatar" aria-hidden="true"><Bot /></span>
            <span className="v12-thinking__dots" aria-hidden="true"><i /><i /><i /></span>
            <span>{t.thinking}</span>
          </div>
        )}
        {guidedFollowUpsAvailable(c) && <GuidedFollowUps c={c} t={t} composerRef={composerRef} />}
        <div ref={c.messagesEndRef} />
      </div>
    </div>
  );
}

function ModuleGlyph({ id }: { id: string }) {
  const Icon = MODULE_ICON[id] ?? GraduationCap;
  return <Icon className="v12-glyph" aria-hidden="true" />;
}

function Message({ c, t, message, canRetry }: { c: TutorController; t: TutorCopy; message: ChatMessage; canRetry: boolean }) {
  const text = c.translateMsgText(message.text, message.id);
  const time = formatStamp(message.timestamp, c.lang);
  if (message.sender === 'user') {
    const failed = message.deliveryState === 'failed';
    return (
      <article className={cx('v12-msg v12-msg--user', failed && 'v12-msg--failed', message.deliveryState === 'sending' && 'v12-msg--sending')} aria-label={t.yourMessage(time)}>
        <div className="v12-msg__bubble"><p className="v12-msg__plain">{text}</p></div>
        <div className="v12-msg__meta">
          {message.deliveryState === 'sending' && <span className="v12-msg__state"><Spinner size="sm" />{t.sending}</span>}
          {failed && <span className="v12-msg__state v12-msg__state--failed"><AlertCircle aria-hidden="true" />{t.notConfirmed}</span>}
          {!message.deliveryState && <time>{time}</time>}
          {failed && canRetry && (
            <Button size="sm" variant="secondary" leadingIcon={<RotateCcw />} disabled={c.loading} onClick={c.retry} aria-describedby={`retry-${message.id}`}>{t.retry}</Button>
          )}
        </div>
        {failed && canRetry && <p id={`retry-${message.id}`} className="v12-visually-hidden">{t.retryHint}</p>}
      </article>
    );
  }
  const module = c.moduleInfo(message.module).label;
  const saved = c.isSaved(message);
  const canAct = message.id !== 'welcome-msg' && !message.transient;
  return (
    <article className={cx('v12-msg v12-msg--ai', message.transient && 'v12-msg--transient')} aria-label={t.replyFrom(module, time)}>
      <span className="v12-msg__avatar" aria-hidden="true"><ModuleGlyph id={message.module} /></span>
      <div className="v12-msg__body">
        <header className="v12-msg__head">
          <span className="v12-msg__author">{module}</span>
          <time className="v12-msg__time">{time}</time>
          {message.transient && <Badge size="sm" tone="warning">{t.offTopic}</Badge>}
          {message.xpEarned ? <Badge size="sm" tone="reward">+{message.xpEarned} XP</Badge> : null}
        </header>
        <div className="v12-prose"><ReactMarkdown>{text}</ReactMarkdown></div>
        {canAct && (
          <div className="v12-msg__actions">
            <Button size="sm" variant="ghost" leadingIcon={c.copiedId === message.id ? <Check /> : <Copy />} onClick={() => c.copyText(text, message.id)}>
              {c.copiedId === message.id ? t.copied : t.copy}
            </Button>
            <Button size="sm" variant="ghost" className={cx(saved && 'v12-msg__saved')} leadingIcon={saved ? <BookmarkCheck /> : <Bookmark />} aria-pressed={saved} onClick={() => c.toggleSave(message)}>
              {saved ? t.savedSolution : t.saveSolution}
            </Button>
          </div>
        )}
      </div>
    </article>
  );
}

function GuidedFollowUps({ c, t, composerRef }: { c: TutorController; t: TutorCopy; composerRef: React.RefObject<HTMLTextAreaElement | null> }) {
  const phrases = GUIDED_PHRASES[c.lang];
  // The existing send handler clears the composer, so one-tap sends stay hidden while a draft exists.
  const draft = c.promptText.trim().length > 0;
  const fillCheck = () => {
    c.setPromptText(c.promptText.startsWith(phrases.check) ? c.promptText : phrases.check + c.promptText);
    // After React commits the new value (a timer also runs in background tabs, unlike rAF).
    window.setTimeout(() => {
      const area = composerRef.current;
      if (!area) return;
      area.focus();
      area.setSelectionRange(area.value.length, area.value.length);
    }, 0);
  };
  return (
    <div className="v12-guided" role="group" aria-labelledby="v12-guided-label" aria-describedby="v12-guided-help">
      <p className="v12-guided__label" id="v12-guided-label"><Sparkles aria-hidden="true" />{t.guidedLabel}</p>
      <div className="v12-guided__actions">
        {!draft && (
          <>
            <button type="button" className="v12-guided__chip" onClick={() => c.send(phrases.hint)}><Lightbulb aria-hidden="true" />{phrases.hint}</button>
            <button type="button" className="v12-guided__chip" onClick={() => c.send(phrases.step)}><ListOrdered aria-hidden="true" />{phrases.step}</button>
            <button type="button" className="v12-guided__chip" onClick={() => c.send(phrases.simpler)}><MessageCircleQuestion aria-hidden="true" />{phrases.simpler}</button>
          </>
        )}
        <button type="button" className="v12-guided__chip" onClick={fillCheck}><ClipboardCheck aria-hidden="true" />{t.guidedCheck}</button>
      </div>
      <p className="v12-guided__help" id="v12-guided-help">{t.guidedHelp}</p>
    </div>
  );
}

/* ----------------------------------------------------------------- composer */
function Composer({ c, t, composerRef }: { c: TutorController; t: TutorCopy; composerRef: React.RefObject<HTMLTextAreaElement | null> }) {
  // Grow with the text up to ~7 lines; the transcript keeps the remaining height.
  useEffect(() => {
    const element = composerRef.current;
    if (!element) return;
    element.style.height = 'auto';
    if (c.promptText) element.style.height = `${Math.min(element.scrollHeight, 184)}px`;
  }, [c.promptText, composerRef]);
  const target = c.moduleInfo(c.selectedModule).label;
  const mismatch = Boolean(c.activeSession && c.activeSession.module !== c.selectedModule);
  const canSend = !c.loading && c.promptText.trim().length > 0;
  return (
    <form className={cx('v12-composer', c.loading && 'v12-composer--busy')} onSubmit={event => { event.preventDefault(); if (canSend) c.send(); }}>
      <div className="v12-composer__box">
        {(c.documentContext || c.imageContext.length > 0) && (
          <ul className="v12-composer__attachments" role="list">
            {c.documentContext && (
              <li className="v12-attachment"><FileText className="v12-attachment__icon" aria-hidden="true" /><span className="v12-attachment__name">{c.documentContext.name}</span>
                <button type="button" className="v12-attachment__remove" aria-label={t.removeAttachment(c.documentContext.name)} onClick={c.removeDocument}><X aria-hidden="true" /></button></li>
            )}
            {c.imageContext.map(image => (
              <li key={image.id} className="v12-attachment"><ImageIcon className="v12-attachment__icon" aria-hidden="true" /><span className="v12-attachment__name">{image.name}</span>
                <button type="button" className="v12-attachment__remove" aria-label={t.removeAttachment(image.name)} onClick={() => c.removeImage(image.id)}><X aria-hidden="true" /></button></li>
            ))}
          </ul>
        )}
        <textarea
          ref={composerRef}
          className="v12-composer__input"
          value={c.promptText}
          rows={1}
          placeholder={t.placeholder}
          aria-label={t.composerLabel}
          aria-describedby="v12-composer-target v12-composer-hint"
          onChange={event => c.setPromptText(event.target.value)}
          onKeyDown={event => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); if (canSend) c.send(); }
          }}
        />
        <div className="v12-composer__toolbar">
          <div className="v12-composer__attach">
            <AttachmentPickerV12 lang={c.lang} disabled={c.loading} document={c.documentContext} images={c.imageContext} onSelectDocument={c.selectDocument} onSelectImages={c.selectImages} />
          </div>
          <button
            type="button"
            id="v12-composer-target"
            className={cx('v12-composer__target', mismatch && 'v12-composer__target--changed')}
            aria-label={`${t.sendsTo(target)}. ${t.changeModule}`}
            onClick={() => document.getElementById(`v12-module-${c.selectedModule}`)?.focus()}
          >
            <ModuleGlyph id={c.selectedModule} /><span>{t.sendsTo(target)}</span>
          </button>
          <span id="v12-composer-hint" className="v12-composer__hint">{t.sendHint}</span>
          <Button type="submit" variant="primary" size="sm" className="v12-composer__send" leadingIcon={c.loading ? undefined : <ArrowUp />} loading={c.loading} disabled={!canSend} aria-label={t.send}>
            <span className="v12-composer__send-label">{t.send}</span>
          </Button>
        </div>
      </div>
    </form>
  );
}

/* --------------------------------------------------------------- saved view */

/** Split text around case-insensitive matches of `query` (presentation only). */
export function highlightParts(text: string, query: string): Array<{ text: string; match: boolean }> {
  const needle = query.trim().toLowerCase();
  if (!needle) return [{ text, match: false }];
  const parts: Array<{ text: string; match: boolean }> = [];
  const haystack = text.toLowerCase();
  let from = 0;
  for (let at = haystack.indexOf(needle); at !== -1; at = haystack.indexOf(needle, from)) {
    if (at > from) parts.push({ text: text.slice(from, at), match: false });
    parts.push({ text: text.slice(at, at + needle.length), match: true });
    from = at + needle.length;
  }
  if (from < text.length) parts.push({ text: text.slice(from), match: false });
  return parts;
}

/** Long answers start collapsed (the full text stays one click away, as in the legacy view). */
export const isLongAnswer = (text: string) => text.length > 420 || text.split('\n').length > 8;

function SavedView({ c, t }: { c: TutorController; t: TutorCopy }) {
  const counts = (id: string) => c.savedNotes.filter(note => note.module === id).length;
  const listRef = useRef<HTMLUListElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const filtered = c.searchQuery.trim() !== '' || c.savedFilterModule !== 'all';
  const guest = !c.authenticatedUserId;
  // Destructive: asks first with a V12 dialog (legacy asks with window.confirm, same question).
  const [confirmClear, setConfirmClear] = useState(false);
  // Deleting one saved solution is irreversible (device storage only): it asks first too.
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);

  // After a note is deleted, keep keyboard focus in the list: the next card, else the previous, else search.
  const removeNote = (id: string) => {
    const index = c.filteredSavedNotes.findIndex(note => note.id === id);
    c.deleteSavedNote(id);
    window.setTimeout(() => {
      const cards = listRef.current?.querySelectorAll<HTMLElement>('.v12-saved-card');
      const target = cards?.[Math.min(index, cards.length - 1)] ?? null;
      (target ?? searchRef.current)?.focus();
    }, 0);
  };
  const resetFilters = () => { c.setSearchQuery(''); c.setSavedFilterModule('all'); searchRef.current?.focus(); };

  return (
    <section className="v12-saved" aria-labelledby="v12-saved-title">
      <div className="v12-saved__inner">
        <header className="v12-saved__head">
          <div>
            <h2 className="v12-saved__title" id="v12-saved-title">{t.savedTitle}</h2>
            <p className="v12-saved__storage">{guest ? t.savedGuest : t.savedStorage(SAVED_NOTES_RETENTION_DAYS, SAVED_NOTES_MAX_COUNT)}</p>
          </div>
          {c.savedNotes.length > 0 && (
            <Button size="sm" variant="ghost" className="v12-saved__clear" leadingIcon={<Trash2 />} onClick={() => setConfirmClear(true)} aria-haspopup="dialog">{t.clearAll}</Button>
          )}
        </header>
        <Dialog
          className="v12-root"
          open={confirmClear}
          onClose={() => setConfirmClear(false)}
          title={c.clearSavedNotesPrompt}
          description={t.clearAllBody}
          closeLabel={t.close}
          size="sm"
          footer={<><Button variant="secondary" data-autofocus onClick={() => setConfirmClear(false)}>{t.cancel}</Button><Button variant="danger" leadingIcon={<Trash2 />} onClick={() => { setConfirmClear(false); c.clearSavedNotesConfirmed(); }}>{t.clearAll}</Button></>}
        />
        <Dialog
          className="v12-root"
          open={pendingDelete !== null}
          onClose={() => setPendingDelete(null)}
          title={t.deleteNoteTitle}
          description={t.deleteNoteBody}
          closeLabel={t.close}
          size="sm"
          footer={<><Button variant="secondary" data-autofocus onClick={() => setPendingDelete(null)}>{t.cancel}</Button><Button variant="danger" leadingIcon={<Trash2 />} onClick={() => { const id = pendingDelete; setPendingDelete(null); if (id) removeNote(id); }}>{t.deleteShort}</Button></>}
        />

        {c.savedNotes.length > 0 && (
          <div className="v12-saved__controls">
            <Input ref={searchRef} label={t.savedSearch} type="search" leadingIcon={<Search />} placeholder={t.savedSearchPlaceholder} value={c.searchQuery} onChange={event => c.setSearchQuery(event.target.value)} />
            <div className="v12-saved__filter">
              <ChipGroup
                label={t.savedFilter}
                value={c.savedFilterModule}
                onValueChange={c.setSavedFilterModule}
                options={[{ value: 'all', label: t.all, count: c.savedNotes.length }, ...c.modules.map(id => ({ value: id, label: c.moduleInfo(id).label, count: counts(id) }))]}
              />
            </div>
            <p className="v12-saved__count" role="status">{t.savedCount(c.filteredSavedNotes.length, c.savedNotes.length)}</p>
          </div>
        )}

        {c.filteredSavedNotes.length === 0
          ? (
            <Card padding="none" className="v12-saved__empty">
              <EmptyState
                icon={<Bookmark />}
                title={c.savedNotes.length === 0 ? t.savedEmptyTitle : t.noMatchTitle}
                description={c.savedNotes.length === 0 ? t.savedEmptyBody : t.noMatchBody}
                actions={c.savedNotes.length === 0
                  ? <Button variant="primary" leadingIcon={<Bot />} onClick={() => c.setActiveSubView('chat')}>{t.askTutor}</Button>
                  : filtered ? <Button variant="secondary" onClick={resetFilters}>{t.resetFilters}</Button> : undefined}
              />
            </Card>
          )
          : (
            <ul ref={listRef} className="v12-saved__list" role="list">
              {c.filteredSavedNotes.map(note => <li key={note.id}><SavedCard c={c} t={t} note={note} onDelete={setPendingDelete} /></li>)}
            </ul>
          )}
      </div>
    </section>
  );
}

function SavedCard({ c, t, note, onDelete }: { c: TutorController; t: TutorCopy; note: SavedNote; onDelete: (id: string) => void }) {
  const Icon = MODULE_ICON[note.module] ?? GraduationCap;
  const long = isLongAnswer(note.response);
  const [expanded, setExpanded] = useState(false);
  const titleId = `v12-saved-q-${note.id}`;
  const bodyId = `v12-saved-a-${note.id}`;
  const copied = c.copiedId === note.id;
  return (
    <article className="v12-saved-card" aria-labelledby={titleId} tabIndex={-1}>
      <div className="v12-saved-card__head">
        <span className="v12-saved-card__module"><span className="v12-saved-card__icon" aria-hidden="true"><Icon /></span>{c.moduleInfo(note.module).label}</span>
        <span className="v12-saved-card__date">{formatStamp(note.savedAt, c.lang)}</span>
      </div>
      <h3 className="v12-saved-card__q" id={titleId}>
        <span className="v12-visually-hidden">{t.question}: </span>
        {highlightParts(note.query, c.searchQuery).map((part, i) => part.match ? <mark key={i}>{part.text}</mark> : <React.Fragment key={i}>{part.text}</React.Fragment>)}
      </h3>
      <div id={bodyId} className={cx('v12-prose v12-saved-card__a', long && !expanded && 'v12-saved-card__a--clamped')}>
        <ReactMarkdown>{note.response}</ReactMarkdown>
      </div>
      <div className="v12-saved-card__actions">
        {long && (
          <Button size="sm" variant="ghost" aria-expanded={expanded} aria-controls={bodyId} trailingIcon={<ChevronDown className={cx('v12-chevron', expanded && 'v12-chevron--up')} />} onClick={() => setExpanded(value => !value)}>
            {expanded ? t.collapse : t.expand}
          </Button>
        )}
        <span className="v12-saved-card__tools">
          <Button size="sm" variant="ghost" leadingIcon={copied ? <Check /> : <Copy />} onClick={() => c.copyText(note.response, note.id)} aria-describedby={titleId}>{copied ? t.copied : t.copy}</Button>
          <Button size="sm" variant="ghost" leadingIcon={<Download />} onClick={() => c.downloadNote(note)} aria-describedby={titleId}>{t.downloadShort}</Button>
          <Button size="sm" variant="ghost" className="v12-saved-card__delete" leadingIcon={<Trash2 />} onClick={() => onDelete(note.id)} aria-describedby={titleId}>{t.deleteShort}</Button>
        </span>
      </div>
    </article>
  );
}
