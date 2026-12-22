import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Ban, MessageCircle, Plus, RefreshCw, Send, UsersRound } from 'lucide-react';
import type { ChatController } from '../../../components/chatController';
import type { DirectConversation, DirectMessage } from '../../../directChat/directChatApi';
import type { Language } from '../../../types';
import { Alert, Button, Dialog, EmptyState } from '../ui';
import { cx } from '../ui/utils';
import { CHAT_COPY, type ChatV12Copy } from './chatCopy';

export const MAX_MESSAGE_LENGTH = 4000; // same maxLength as the legacy input

const LOCALE: Record<Language, string> = { ru: 'ru-RU', kk: 'kk-KZ', en: 'en-GB' };
const KK_MONTHS = ['қаң.', 'ақп.', 'нау.', 'сәу.', 'мам.', 'мау.', 'шіл.', 'там.', 'қыр.', 'қаз.', 'қар.', 'жел.'];

export const personName = (conversation: DirectConversation | null) => conversation?.other_user?.display_name || conversation?.other_user?.username || 'Engineer';
const initial = (name: string, lang: Language) => name.slice(0, 1).toLocaleUpperCase(LOCALE[lang]);

export function formatTime(value: string, lang: Language): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleTimeString(LOCALE[lang], { hour: '2-digit', minute: '2-digit' });
}
function shortDate(date: Date, lang: Language): string {
  return lang === 'kk' ? `${date.getDate()} ${KK_MONTHS[date.getMonth()]}` : date.toLocaleDateString(LOCALE[lang], { day: 'numeric', month: 'short' });
}
/** Inbox time: HH:MM today, otherwise the day (the legacy list shows the day only). */
export function listStamp(value: string, lang: Language, now = new Date()): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toDateString() === now.toDateString() ? formatTime(value, lang) : shortDate(date, lang);
}
export function dayLabel(value: string, lang: Language, t: ChatV12Copy, now = new Date()): string {
  const date = new Date(value);
  const yesterday = new Date(now); yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === now.toDateString()) return t.today;
  if (date.toDateString() === yesterday.toDateString()) return t.yesterday;
  return lang === 'kk' ? `${date.getDate()} ${KK_MONTHS[date.getMonth()]} ${date.getFullYear()}` : date.toLocaleDateString(LOCALE[lang], { day: 'numeric', month: 'long', year: 'numeric' });
}

/** Messages grouped by calendar day (presentation only; order is the owner's). */
export function groupByDay(messages: DirectMessage[]): Array<{ key: string; first: string; messages: DirectMessage[] }> {
  const groups: Array<{ key: string; first: string; messages: DirectMessage[] }> = [];
  for (const message of messages) {
    const key = new Date(message.created_at).toDateString();
    const last = groups[groups.length - 1];
    if (last && last.key === key) last.messages.push(message);
    else groups.push({ key, first: message.created_at, messages: [message] });
  }
  return groups;
}

/**
 * V12 Messages. Data, selection, reading, sending and polling belong to DirectChatTab (controller).
 * The only local state is the phone view (inbox or conversation): returning to the inbox does not
 * clear the owner's selection, so background polling cannot re-open a conversation on its own.
 */
export function MessagesV12({ controller: c }: { controller: ChatController }) {
  const t = CHAT_COPY[c.lang];
  const [view, setView] = useState<'inbox' | 'thread'>(c.initialConversationId ? 'thread' : 'inbox');
  const threadHeading = useRef<HTMLHeadingElement>(null);
  const inboxRef = useRef<HTMLUListElement>(null);
  const lastEntry = useRef(c.initialConversationId);
  // A new entry from Projects (initialConversationId) opens that conversation.
  useEffect(() => {
    if (c.initialConversationId && c.initialConversationId !== lastEntry.current) setView('thread');
    lastEntry.current = c.initialConversationId;
  }, [c.initialConversationId]);

  if (!c.authenticated) {
    return (
      <div className="v12-root v12-chat v12-chat--guest">
        <header className="v12-chat__head"><div><h1 className="v12-chat__title">{c.copy.title}</h1><p className="v12-chat__subtitle">{c.copy.subtitle}</p></div></header>
        <div className="v12-chat__guest">
          <EmptyState icon={<MessageCircle />} title={t.guestTitle} description={c.copy.signIn} actions={<Button variant="primary" onClick={c.requireAuth}>{c.copy.signInAction}</Button>} />
        </div>
      </div>
    );
  }

  const open = (id: string) => {
    c.select(id);
    setView('thread');
    window.setTimeout(() => threadHeading.current?.focus(), 0);
  };
  const back = () => {
    setView('inbox');
    window.setTimeout(() => inboxRef.current?.querySelector<HTMLElement>('[aria-current="true"]')?.focus(), 0);
  };
  const unread = c.conversations.reduce((sum, conversation) => sum + conversation.unread_count, 0);

  return (
    <div className="v12-root v12-chat" data-view={view}>
      <header className="v12-chat__head">
        <div>
          <h1 className="v12-chat__title">{c.copy.title}</h1>
          <p className="v12-chat__subtitle">{c.copy.subtitle}</p>
        </div>
        <Button variant="secondary" leadingIcon={<Plus />} onClick={c.openStart} aria-haspopup="dialog">{c.copy.start}</Button>
      </header>
      {c.error && <Alert tone="danger" live className="v12-chat__error">{c.error}</Alert>}

      <div className="v12-chat__layout">
        <aside className="v12-chat__inbox" aria-labelledby="v12-chat-inbox-title">
          <div className="v12-chat__inbox-head">
            <h2 id="v12-chat-inbox-title">{t.inboxCount(c.conversations.length)}</h2>
            {unread > 0 && <span className="v12-chat__unread-total">{t.unreadTotal(unread)}</span>}
          </div>
          {c.loading
            ? <div className="v12-chat__skeleton" role="status" aria-label={c.copy.loading}><i /><i /><i /><i /></div>
            : c.conversations.length === 0
              ? (
                <div className="v12-chat__empty">
                  <EmptyState compact icon={<MessageCircle />} title={c.copy.empty} description={c.copy.emptyHint} actions={<Button variant="secondary" leadingIcon={<Plus />} onClick={c.openStart}>{c.copy.start}</Button>} />
                </div>
              )
              : (
                <ul ref={inboxRef} className="v12-chat__list" role="list">
                  {c.conversations.map(conversation => <li key={conversation.id}><InboxRow c={c} t={t} conversation={conversation} onOpen={open} /></li>)}
                </ul>
              )}
        </aside>

        <section className="v12-chat__thread" aria-labelledby={c.selected ? 'v12-chat-thread-title' : undefined} aria-label={c.selected ? undefined : c.copy.title}>
          {!c.selected
            ? <div className="v12-chat__placeholder"><EmptyState icon={<MessageCircle />} title={c.copy.choose} description={c.copy.emptyHint} /></div>
            : <Thread c={c} t={t} headingRef={threadHeading} onBack={back} view={view} />}
        </section>
      </div>

      <Dialog
        className="v12-root"
        open={c.startOpen}
        onClose={c.closeStart}
        title={c.copy.startTitle}
        description={c.copy.startHint}
        closeLabel={c.copy.close}
        size="md"
      >
        {c.startLoading
          ? <p className="v12-chat__status" role="status"><RefreshCw className="v12-chat__spin" aria-hidden="true" />{c.copy.starting}</p>
          : c.candidates.length === 0
            ? <EmptyState compact icon={<UsersRound />} title={c.copy.noEligible} />
            : (
              <ul className="v12-chat__candidates" role="list" aria-label={t.startOpenLabel}>
                {c.candidates.map(candidate => (
                  <li key={candidate.key}>
                    <button type="button" className="v12-chat__candidate" onClick={() => c.startConversation(candidate)}>
                      <span className="v12-chat__avatar" aria-hidden="true">{initial(candidate.name, c.lang)}</span>
                      <span className="v12-chat__candidate-text"><strong>{candidate.name}</strong><span>{candidate.project} · {candidate.context}</span></span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
      </Dialog>
    </div>
  );
}

function InboxRow({ c, t, conversation, onOpen }: { c: ChatController; t: ChatV12Copy; conversation: DirectConversation; onOpen: (id: string) => void }) {
  const name = personName(conversation);
  const selected = conversation.id === c.selectedId;
  const last = conversation.last_message;
  const mine = last && last.sender_id === c.currentUserId;
  return (
    <button type="button" className={cx('v12-chat__row', selected && 'v12-chat__row--selected', conversation.unread_count > 0 && 'v12-chat__row--unread')} aria-current={selected ? 'true' : undefined} onClick={() => onOpen(conversation.id)}>
      <span className="v12-chat__avatar" aria-hidden="true">{initial(name, c.lang)}</span>
      <span className="v12-chat__row-body">
        <span className="v12-chat__row-top">
          <strong className="v12-chat__row-name">{name}</strong>
          {last && <time className="v12-chat__row-time" dateTime={last.created_at}>{listStamp(last.created_at, c.lang)}</time>}
        </span>
        <span className="v12-chat__row-bottom">
          <span className="v12-chat__row-preview">{last ? `${mine ? t.you : ''}${last.content}` : c.copy.choose}</span>
          {conversation.unread_count > 0 && <span className="v12-chat__badge v12-numeric" aria-label={t.unreadBadge(conversation.unread_count)}>{conversation.unread_count}</span>}
        </span>
      </span>
    </button>
  );
}

function Thread({ c, t, headingRef, onBack, view }: { c: ChatController; t: ChatV12Copy; headingRef: React.RefObject<HTMLHeadingElement | null>; onBack: () => void; view: 'inbox' | 'thread' }) {
  const name = personName(c.selected);
  const transcript = useRef<HTMLDivElement>(null);
  const count = c.messages.length;
  // Keep the newest message in view when the conversation changes, a message arrives or the phone view
  // switches to the conversation (a hidden transcript has no height to scroll).
  useEffect(() => {
    const node = transcript.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [c.selectedId, count, view]);
  const length = c.draft.length;
  const [confirmBlock, setConfirmBlock] = useState(false);
  const blocked = c.blockedByMe || c.deliveryBlocked;
  return (
    <>
      <header className="v12-chat__thread-head">
        <Button variant="ghost" size="sm" className="v12-chat__back" leadingIcon={<ArrowLeft />} onClick={onBack}>{c.copy.back}</Button>
        <span className="v12-chat__avatar v12-chat__avatar--lg" aria-hidden="true">{initial(name, c.lang)}</span>
        <div className="v12-chat__thread-id">
          <h2 id="v12-chat-thread-title" ref={headingRef} tabIndex={-1}>{name}</h2>
          <p>{c.copy.collaborator}</p>
        </div>
        {c.selected?.other_user && !c.blockedByMe && (
          <Button variant="ghost" size="sm" className="v12-chat__block" leadingIcon={<Ban />} loading={c.blockBusy} disabled={c.blockBusy} onClick={() => setConfirmBlock(true)}>{t.block}</Button>
        )}
      </header>
      {blocked && (
        <Alert tone="warning" live className="v12-chat__blocked" action={c.selected?.other_user ? <Button size="sm" variant="secondary" loading={c.blockBusy} disabled={c.blockBusy} onClick={c.unblock}>{t.unblock}</Button> : undefined}>
          {c.blockedByMe ? t.blockedByMe(name) : t.deliveryBlocked}
        </Alert>
      )}
      <Dialog
        className="v12-root v12-chat__block-dialog"
        open={confirmBlock}
        onClose={() => setConfirmBlock(false)}
        title={t.blockTitle(name)}
        description={t.blockBody(name)}
        closeLabel={t.close}
        size="sm"
        footer={<><Button variant="secondary" data-autofocus onClick={() => setConfirmBlock(false)}>{t.keep}</Button><Button variant="danger" leadingIcon={<Ban />} onClick={() => { setConfirmBlock(false); if (!c.blockBusy) c.block(); }}>{t.blockConfirm}</Button></>}
      />
      <div ref={transcript} className="v12-chat__transcript" role="log" aria-label={t.conversationWith(name)} aria-live="polite">
        {count === 0
          ? <p className="v12-chat__no-messages">{t.noMessages}</p>
          : groupByDay(c.messages).map(group => (
            <section key={group.key} className="v12-chat__day" aria-label={dayLabel(group.first, c.lang, t)}>
              <p className="v12-chat__day-label" aria-hidden="true"><span>{dayLabel(group.first, c.lang, t)}</span></p>
              <ol className="v12-chat__messages" role="list">
                {group.messages.map((message, index) => {
                  const mine = message.sender_id === c.currentUserId;
                  const continued = index > 0 && group.messages[index - 1].sender_id === message.sender_id;
                  return (
                    <li key={message.id} className={cx('v12-chat__msg', mine ? 'v12-chat__msg--mine' : 'v12-chat__msg--theirs', continued && 'v12-chat__msg--continued')}>
                      <div className="v12-chat__bubble">
                        <span className="v12-visually-hidden">{mine ? t.you : `${name}: `}</span>
                        <p>{message.content}</p>
                        <span className="v12-chat__meta">
                          <time dateTime={message.created_at}>{formatTime(message.created_at, c.lang)}</time>
                          {message.edited_at && <span> · {t.edited}</span>}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
      </div>
      <form className="v12-chat__composer" onSubmit={c.submit}>
        <label className="v12-visually-hidden" htmlFor="v12-chat-input">{c.copy.placeholder}</label>
        <input
          id="v12-chat-input"
          className="v12-chat__input"
          maxLength={MAX_MESSAGE_LENGTH}
          value={c.draft}
          onChange={event => c.setDraft(event.target.value)}
          placeholder={blocked ? t.composerBlocked : c.copy.placeholder}
          aria-describedby="v12-chat-hint"
          autoComplete="off"
          disabled={blocked}
        />
        <Button type="submit" variant="primary" className="v12-chat__send" leadingIcon={<Send />} loading={c.sending} disabled={blocked || c.sending || !c.draft.trim()} aria-label={c.copy.send}>
          <span className="v12-chat__send-label">{c.copy.send}</span>
        </Button>
        <p id="v12-chat-hint" className="v12-chat__hint">
          <span>{t.sendHint} · {t.pollNote}</span>
          {length > MAX_MESSAGE_LENGTH - 500 && <span className="v12-numeric">{t.counter(length, MAX_MESSAGE_LENGTH)}</span>}
        </p>
      </form>
    </>
  );
}
