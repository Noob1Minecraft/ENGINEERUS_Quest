import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, MessageCircle, Plus, Send, UsersRound, X } from 'lucide-react';
import type { Language } from '../types';
import {
  createDirectConversation,
  listDirectChatEligibleContacts,
  listDirectConversations,
  listDirectMessages,
  markDirectConversationRead,
  sendDirectMessage,
  blockDirectChatUser,
  listDirectChatBlocks,
  unblockDirectChatUser,
  type DirectChatEligibleContact,
  type DirectConversation,
  type DirectMessage,
} from '../directChat/directChatApi';
import { directChatPollDelay } from '../directChat/pollingPolicy';
import { Button, EmptyState, LoadingState } from './ui';
import { useDialogFocus } from '../hooks/useDialogFocus';
import type { ChatController } from './chatController';
import { ApiError } from '../utils/api';

const TEXT = {
  ru: {
    title: 'Сообщения', subtitle: 'Рабочие диалоги с участниками совместных проектов.', empty: 'Личных диалогов пока нет.',
    emptyHint: 'Начать разговор можно с участником, доступным по принятой заявке или приглашению.', choose: 'Выберите диалог, чтобы продолжить обсуждение.',
    placeholder: 'Написать участнику…', send: 'Отправить', signIn: 'Войдите, чтобы открыть сообщения.', signInAction: 'Войти', start: 'Начать разговор',
    startTitle: 'Новый разговор', startHint: 'Показаны только участники, доступные по действующим проектным связям.',
    noEligible: 'Сейчас нет участников, с которыми можно начать новый разговор.', close: 'Закрыть', back: 'К диалогам',
    owner: 'Владелец проекта', collaborator: 'Участник проекта', loading: 'Загружаем диалоги…', starting: 'Открываем разговор…', unread: 'непрочитанных', error: 'Не удалось выполнить действие с сообщениями. Повторите позже.',
  },
  kk: {
    title: 'Хабарламалар', subtitle: 'Ортақ жобалар қатысушыларымен жұмыс диалогтары.', empty: 'Жеке диалогтар әзірге жоқ.',
    emptyHint: 'Қабылданған өтінім немесе шақыру арқылы қолжетімді қатысушымен сөйлесуге болады.', choose: 'Талқылауды жалғастыру үшін диалогты таңдаңыз.',
    placeholder: 'Қатысушыға жазыңыз…', send: 'Жіберу', signIn: 'Хабарламаларды ашу үшін кіріңіз.', signInAction: 'Кіру', start: 'Сөйлесуді бастау',
    startTitle: 'Жаңа сөйлесу', startHint: 'Тек қолданыстағы жоба байланысы бойынша қолжетімді қатысушылар көрсетіледі.',
    noEligible: 'Қазір жаңа сөйлесуді бастауға болатын қатысушылар жоқ.', close: 'Жабу', back: 'Диалогтарға',
    owner: 'Жоба иесі', collaborator: 'Жоба қатысушысы', loading: 'Диалогтар жүктелуде…', starting: 'Сөйлесу ашылуда…', unread: 'оқылмаған', error: 'Хабарламалармен әрекетті орындау мүмкін болмады. Кейінірек қайталап көріңіз.',
  },
  en: {
    title: 'Messages', subtitle: 'Working conversations with people from shared projects.', empty: 'No direct conversations yet.',
    emptyHint: 'You can start with someone made eligible by an accepted application or invitation.', choose: 'Choose a conversation to continue the discussion.',
    placeholder: 'Message a collaborator…', send: 'Send', signIn: 'Sign in to open messages.', signInAction: 'Sign in', start: 'Start conversation',
    startTitle: 'New conversation', startHint: 'Only people eligible through an existing project relationship are shown.',
    noEligible: 'There are no eligible collaborators for a new conversation right now.', close: 'Close', back: 'Back to conversations',
    owner: 'Project owner', collaborator: 'Project collaborator', loading: 'Loading conversations…', starting: 'Opening conversation…', unread: 'unread', error: 'The messaging action could not be completed. Please try again.',
  },
} satisfies Record<Language, Record<string, string>>;

export type ChatCopy = typeof TEXT['ru'];

type ConversationCandidate = { key: string; profileId: string; projectId: string; name: string; project: string; context: string };

function name(conversation: DirectConversation) {
  return conversation.other_user?.display_name || conversation.other_user?.username || 'Engineer';
}

function errorText(_error: unknown, lang: Language) {
  return TEXT[lang].error;
}

function eligibleCandidates(contacts: DirectChatEligibleContact[], lang: Language): ConversationCandidate[] {
  const copy = TEXT[lang];
  const rows = contacts.map((contact): ConversationCandidate => ({
    key: `${contact.profile.id}:${contact.project_id}`,
    profileId: contact.profile.id,
    projectId: contact.project_id,
    name: contact.profile.display_name || contact.profile.username || copy.collaborator,
    project: contact.project_title,
    context: contact.relationship_kind === 'owner' ? copy.owner : contact.role_title || copy.collaborator,
  }));
  return [...new Map(rows.map((row) => [`${row.profileId}:${row.projectId}`, row])).values()];
}

export function DirectChatTab({ authenticated, currentUserId, lang, initialConversationId, onRequireAuth, renderV12 }: {
  authenticated: boolean; currentUserId: string | null; lang: Language; initialConversationId?: string | null; onRequireAuth: () => void;
  /** DEV-only alternative presentation (V12). Receives this component's own state and handlers. */
  renderV12?: (controller: ChatController) => React.ReactNode;
}) {
  const copy = TEXT[lang];
  const [conversations, setConversations] = useState<DirectConversation[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(initialConversationId ?? null);
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [startOpen, setStartOpen] = useState(false);
  const [startLoading, setStartLoading] = useState(false);
  const [candidates, setCandidates] = useState<ConversationCandidate[]>([]);
  const startTriggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const startDialogRef = useRef<HTMLElement>(null);
  const selectedRef = useRef(selectedId); selectedRef.current = selectedId;
  useDialogFocus({ open: startOpen, onClose: () => setStartOpen(false), dialogRef: startDialogRef, initialFocusRef: closeRef, enabled: !renderV12 });

  const refreshConversations = useCallback(async () => {
    const result = await listDirectConversations();
    setConversations(result.conversations);
    setSelectedId((current) => current ?? initialConversationId ?? result.conversations[0]?.id ?? null);
    return result.conversations;
  }, [initialConversationId]);

  const refreshMessages = useCallback(async (conversationId: string, markRead: boolean) => {
    const result = await listDirectMessages(conversationId);
    if (selectedRef.current !== conversationId) return;
    setMessages((current) => {
      const merged = new Map([...current, ...result.messages].map((message) => [message.id, message]));
      return [...merged.values()].sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id));
    });
    if (markRead) await markDirectConversationRead(conversationId);
  }, []);

  useEffect(() => {
    if (!authenticated) { setConversations([]); setMessages([]); return; }
    let active = true; setLoading(true); setError('');
    refreshConversations().catch((requestError) => { if (active) setError(errorText(requestError, lang)); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [authenticated, lang, refreshConversations]);

  useEffect(() => {
    if (!selectedId || !authenticated) { setMessages([]); return; }
    setMessages([]); void refreshMessages(selectedId, true).catch((requestError) => setError(errorText(requestError, lang)));
  }, [authenticated, lang, selectedId, refreshMessages]);

  useEffect(() => {
    if (!authenticated) return;
    let active = true; let timer: number | undefined; let failures = 0; let inFlight = false;
    const schedule = () => {
      if (!active || document.visibilityState !== 'visible') return;
      if (timer !== undefined) window.clearTimeout(timer);
      timer = window.setTimeout(() => { void poll(); }, directChatPollDelay(failures));
    };
    const poll = async () => {
      if (!active || inFlight || document.visibilityState !== 'visible') return;
      inFlight = true;
      try {
        const latestConversations = await refreshConversations();
        const conversationId = selectedRef.current;
        if (conversationId) {
          const hasUnread = (latestConversations.find(({ id }) => id === conversationId)?.unread_count ?? 0) > 0;
          await refreshMessages(conversationId, hasUnread);
        }
        failures = 0;
      } catch { failures += 1; }
      finally { inFlight = false; schedule(); }
    };
    const pollNow = () => { if (document.visibilityState !== 'visible') return; if (timer !== undefined) window.clearTimeout(timer); void poll(); };
    const onVisibilityChange = () => { if (document.visibilityState === 'visible') pollNow(); };
    schedule(); window.addEventListener('focus', pollNow); document.addEventListener('visibilitychange', onVisibilityChange);
    return () => { active = false; if (timer !== undefined) window.clearTimeout(timer); window.removeEventListener('focus', pollNow); document.removeEventListener('visibilitychange', onVisibilityChange); };
  }, [authenticated, refreshConversations, refreshMessages]);

  const selected = useMemo(() => conversations.find(({ id }) => id === selectedId) ?? null, [conversations, selectedId]);

  async function openStartConversation(): Promise<void> {
    setStartOpen(true); setStartLoading(true); setError('');
    try {
      const { contacts } = await listDirectChatEligibleContacts();
      setCandidates(eligibleCandidates(contacts, lang));
    } catch (requestError) { setError(errorText(requestError, lang)); }
    finally { setStartLoading(false); }
  }

  async function startConversation(candidate: ConversationCandidate): Promise<void> {
    setStartLoading(true); setError('');
    try {
      const { conversation_id } = await createDirectConversation(candidate.profileId, candidate.projectId);
      await refreshConversations(); setSelectedId(conversation_id); setStartOpen(false);
    } catch (requestError) { setError(errorText(requestError, lang)); }
    finally { setStartLoading(false); }
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault(); const content = draft.trim(); if (!selectedId || !content || sending) return;
    setSending(true); setError('');
    try {
      const { message } = await sendDirectMessage(selectedId, content);
      setMessages((current) => current.some(({ id }) => id === message.id) ? current : [...current, message]);
      setDraft(''); await refreshConversations();
    } catch (requestError) {
      if (requestError instanceof ApiError && requestError.code === 'direct_chat_blocked') {
        setDeliveryBlocked((current) => new Set(current).add(selectedId));
      }
      setError(errorText(requestError, lang));
    }
    finally { setSending(false); }
  }

  // Blocking (existing backend). One request at a time; the state reflects only confirmed results.
  const [blockedIds, setBlockedIds] = useState<Set<string>>(() => new Set());
  const [deliveryBlocked, setDeliveryBlocked] = useState<Set<string>>(() => new Set());
  const [blockBusy, setBlockBusy] = useState(false);
  const blockInFlight = useRef(false);
  const blockRevision = useRef(0);

  // Restore the user's own blocks when Messages loads or reloads (V12 shows block state). A failure
  // leaves the list empty: the server still refuses blocked messages, and that refusal is shown as
  // deliveryBlocked. A block/unblock confirmed while the list was loading wins over the older list.
  // Boolean, not the render function itself: the prop is a new closure on every render.
  const showsBlockState = Boolean(renderV12);
  useEffect(() => {
    if (!authenticated || !showsBlockState) { setBlockedIds(new Set()); return; }
    let active = true; const revision = blockRevision.current;
    listDirectChatBlocks()
      .then(({ blocks }) => {
        if (!active || revision !== blockRevision.current) return;
        setBlockedIds(new Set((Array.isArray(blocks) ? blocks : []).map(({ profile_id }) => profile_id).filter((id) => typeof id === 'string')));
      })
      .catch(() => { /* keep the confirmed in-session state; server enforcement is unchanged */ });
    return () => { active = false; };
  }, [authenticated, showsBlockState, currentUserId]);

  async function changeBlock(profileId: string, blocked: boolean) {
    if (blockInFlight.current) return;
    blockInFlight.current = true; blockRevision.current += 1; setBlockBusy(true); setError('');
    try {
      if (blocked) await blockDirectChatUser(profileId); else await unblockDirectChatUser(profileId);
      setBlockedIds((current) => { const next = new Set(current); if (blocked) next.add(profileId); else next.delete(profileId); return next; });
      if (!blocked) {
        const affected = conversations.filter((conversation) => conversation.other_user?.id === profileId).map(({ id }) => id);
        setDeliveryBlocked((current) => { const next = new Set(current); for (const id of affected) next.delete(id); return next; });
      }
    } catch (requestError) { setError(errorText(requestError, lang)); }
    finally { blockInFlight.current = false; setBlockBusy(false); }
  }

  if (renderV12) {
    const controller: ChatController = {
      lang, copy, authenticated, requireAuth: onRequireAuth, currentUserId, initialConversationId: initialConversationId ?? null,
      conversations, selectedId, selected, select: setSelectedId, messages, draft, setDraft, submit: (event) => { void submit(event); },
      loading, sending, error, startOpen, openStart: () => { void openStartConversation(); }, closeStart: () => setStartOpen(false),
      startLoading, candidates, startConversation: (candidate) => { void startConversation(candidate); },
      blockedByMe: Boolean(selected?.other_user && blockedIds.has(selected.other_user.id)),
      deliveryBlocked: Boolean(selectedId && deliveryBlocked.has(selectedId)),
      blockBusy,
      block: () => { if (selected?.other_user) void changeBlock(selected.other_user.id, true); },
      unblock: () => { if (selected?.other_user) void changeBlock(selected.other_user.id, false); },
    };
    return <>{renderV12(controller)}</>;
  }

  if (!authenticated) return <section className="eq-collab-guest"><MessageCircle aria-hidden="true" /><p>{copy.signIn}</p><Button onClick={onRequireAuth}>{copy.signInAction}</Button></section>;

  return <section className="eq-direct-chat" aria-labelledby="direct-chat-title">
    <header className="eq-direct-chat__header"><div><h1 id="direct-chat-title"><MessageCircle aria-hidden="true" />{copy.title}</h1><p>{copy.subtitle}</p></div><button ref={startTriggerRef} type="button" className="eq-button eq-button--secondary" onClick={() => void openStartConversation()}><Plus aria-hidden="true" />{copy.start}</button></header>
    {error && <div role="alert" className="eq-inline-alert eq-inline-alert--error">{error}</div>}
    <div className="eq-direct-chat__layout">
      <aside className={selected ? 'eq-direct-chat__list eq-direct-chat__list--mobile-hidden' : 'eq-direct-chat__list'} aria-label={copy.title}>
        {loading ? <LoadingState label={copy.loading} /> : conversations.length === 0 ? <EmptyState title={copy.empty} description={copy.emptyHint} action={<Button variant="secondary" onClick={() => void openStartConversation()}>{copy.start}</Button>} /> : conversations.map((conversation) => <button type="button" key={conversation.id} onClick={() => setSelectedId(conversation.id)} aria-pressed={selectedId === conversation.id} className="eq-conversation-row">
          <span className="eq-conversation-row__avatar" aria-hidden="true">{name(conversation).slice(0, 1).toLocaleUpperCase(lang)}</span>
          <span className="eq-conversation-row__body"><strong>{name(conversation)}</strong><span>{conversation.last_message?.content || copy.choose}</span></span>
          <span className="eq-conversation-row__meta">{conversation.last_message && <time dateTime={conversation.last_message.created_at}>{new Date(conversation.last_message.created_at).toLocaleDateString(lang, { day: '2-digit', month: 'short' })}</time>}{conversation.unread_count > 0 && <span className="eq-unread" aria-label={`${conversation.unread_count} ${copy.unread}`}>{conversation.unread_count}</span>}</span>
        </button>)}
      </aside>
      <div className={selected ? 'eq-direct-chat__conversation' : 'eq-direct-chat__conversation eq-direct-chat__conversation--mobile-hidden'}>
        {!selected ? <EmptyState title={copy.choose} description={copy.emptyHint} /> : <>
          <div className="eq-direct-chat__person"><button type="button" className="eq-chat-back" onClick={() => setSelectedId(null)} aria-label={copy.back}><ArrowLeft aria-hidden="true" /></button><span className="eq-conversation-row__avatar" aria-hidden="true">{name(selected).slice(0, 1).toLocaleUpperCase(lang)}</span><div><strong>{name(selected)}</strong><span>{copy.collaborator}</span></div></div>
          <div className="eq-direct-chat__messages" aria-label="Direct messages">{messages.length === 0 ? <EmptyState title={copy.choose} /> : messages.map((message) => <div key={message.id} className={message.sender_id === currentUserId ? 'eq-human-message eq-human-message--mine' : 'eq-human-message'}><div><p>{message.content}</p><time dateTime={message.created_at}>{new Date(message.created_at).toLocaleTimeString(lang, { hour: '2-digit', minute: '2-digit' })}</time></div></div>)}</div>
          <form onSubmit={submit} className="eq-direct-chat__composer"><label className="sr-only" htmlFor="direct-message-input">{copy.placeholder}</label><input id="direct-message-input" maxLength={4000} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={copy.placeholder} /><Button type="submit" disabled={sending || !draft.trim()} aria-label={copy.send}><Send aria-hidden="true" /><span>{copy.send}</span></Button></form>
        </>}
      </div>
    </div>
    {startOpen && <div className="eq-dialog-backdrop" onMouseDown={(event) => { if (event.currentTarget === event.target) setStartOpen(false); }}><section ref={startDialogRef} role="dialog" aria-modal="true" aria-labelledby="start-conversation-title" className="eq-start-conversation"><header><div><h2 id="start-conversation-title">{copy.startTitle}</h2><p>{copy.startHint}</p></div><button ref={closeRef} type="button" onClick={() => setStartOpen(false)} aria-label={copy.close}><X aria-hidden="true" /></button></header>{startLoading ? <LoadingState label={copy.starting} /> : candidates.length === 0 ? <EmptyState title={copy.noEligible} description={copy.startHint} /> : <div className="eq-start-conversation__list">{candidates.map((candidate) => <button type="button" key={candidate.key} onClick={() => void startConversation(candidate)}><UsersRound aria-hidden="true" /><span><strong>{candidate.name}</strong><span>{candidate.project} · {candidate.context}</span></span></button>)}</div>}</section></div>}
  </section>;
}
