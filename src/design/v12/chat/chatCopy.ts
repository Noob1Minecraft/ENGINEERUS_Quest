import type { Language } from '../../../types';

/** V12-only strings for Messages. Existing labels and errors come from DirectChatTab through the controller. */
type Copy = {
  inbox: string; inboxCount: (n: number) => string; unreadTotal: (n: number) => string; you: string;
  today: string; yesterday: string; noMessages: string; counter: (n: number, max: number) => string;
  sendHint: string; edited: string; pollNote: string; conversationWith: (name: string) => string; transcript: string;
  unreadBadge: (n: number) => string; guestTitle: string; startOpenLabel: string;
};

const ru: Copy = {
  inbox: 'Диалоги', inboxCount: n => `Диалоги · ${n}`, unreadTotal: n => `Непрочитанных: ${n}`, you: 'Вы: ',
  today: 'Сегодня', yesterday: 'Вчера', noMessages: 'Сообщений пока нет. Напишите первым.', counter: (n, max) => `${n} / ${max}`,
  sendHint: 'Enter — отправить', edited: 'изменено', pollNote: 'Новые сообщения подгружаются автоматически.', conversationWith: name => `Диалог с ${name}`, transcript: 'Сообщения диалога',
  unreadBadge: n => `${n} непрочитанных`, guestTitle: 'Сообщения доступны после входа', startOpenLabel: 'Выберите участника',
};
const kk: Copy = {
  inbox: 'Диалогтар', inboxCount: n => `Диалогтар · ${n}`, unreadTotal: n => `Оқылмаған: ${n}`, you: 'Сіз: ',
  today: 'Бүгін', yesterday: 'Кеше', noMessages: 'Хабарламалар әзірге жоқ. Бірінші болып жазыңыз.', counter: (n, max) => `${n} / ${max}`,
  sendHint: 'Enter — жіберу', edited: 'өзгертілді', pollNote: 'Жаңа хабарламалар автоматты түрде жүктеледі.', conversationWith: name => `${name}: диалог`, transcript: 'Диалог хабарламалары',
  unreadBadge: n => `${n} оқылмаған`, guestTitle: 'Хабарламалар кіргеннен кейін қолжетімді', startOpenLabel: 'Қатысушыны таңдаңыз',
};
const en: Copy = {
  inbox: 'Conversations', inboxCount: n => `Conversations · ${n}`, unreadTotal: n => `Unread: ${n}`, you: 'You: ',
  today: 'Today', yesterday: 'Yesterday', noMessages: 'No messages yet. Write the first one.', counter: (n, max) => `${n} / ${max}`,
  sendHint: 'Enter to send', edited: 'edited', pollNote: 'New messages load automatically.', conversationWith: name => `Conversation with ${name}`, transcript: 'Conversation messages',
  unreadBadge: n => `${n} unread`, guestTitle: 'Messages are available after sign-in', startOpenLabel: 'Choose a collaborator',
};

export const CHAT_COPY: Record<Language, Copy> = { ru, kk, en };
export type ChatV12Copy = Copy;
