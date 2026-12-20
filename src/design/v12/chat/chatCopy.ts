import type { Language } from '../../../types';

/** V12-only strings for Messages. Existing labels and errors come from DirectChatTab through the controller. */
type Copy = {
  inbox: string; inboxCount: (n: number) => string; unreadTotal: (n: number) => string; you: string;
  today: string; yesterday: string; noMessages: string; counter: (n: number, max: number) => string;
  sendHint: string; edited: string; pollNote: string; conversationWith: (name: string) => string; transcript: string;
  unreadBadge: (n: number) => string; guestTitle: string; startOpenLabel: string;
  block: string; unblock: string; blockTitle: (name: string) => string; blockBody: (name: string) => string; blockConfirm: string; keep: string; close: string;
  blockedByMe: (name: string) => string; deliveryBlocked: string; composerBlocked: string;
};

const ru: Copy = {
  inbox: 'Диалоги', inboxCount: n => `Диалоги · ${n}`, unreadTotal: n => `Непрочитанных: ${n}`, you: 'Вы: ',
  today: 'Сегодня', yesterday: 'Вчера', noMessages: 'Сообщений пока нет. Напишите первым.', counter: (n, max) => `${n} / ${max}`,
  sendHint: 'Enter — отправить', edited: 'изменено', pollNote: 'Новые сообщения подгружаются автоматически.', conversationWith: name => `Диалог с ${name}`, transcript: 'Сообщения диалога',
  unreadBadge: n => `${n} непрочитанных`, guestTitle: 'Сообщения доступны после входа', startOpenLabel: 'Выберите участника',
  block: 'Заблокировать', unblock: 'Разблокировать', blockTitle: n => `Заблокировать пользователя ${n}?`, blockBody: n => `Вы не сможете писать друг другу в личных сообщениях, пока блокировка действует. ${n} не получит уведомления о блокировке.`, blockConfirm: 'Заблокировать', keep: 'Оставить как есть', close: 'Закрыть',
  blockedByMe: n => `Вы заблокировали пользователя ${n}. Отправка сообщений в этой беседе недоступна.`, deliveryBlocked: 'Сервер не принял сообщение: переписка ограничена одним из участников.', composerBlocked: 'Отправка недоступна',
};
const kk: Copy = {
  inbox: 'Диалогтар', inboxCount: n => `Диалогтар · ${n}`, unreadTotal: n => `Оқылмаған: ${n}`, you: 'Сіз: ',
  today: 'Бүгін', yesterday: 'Кеше', noMessages: 'Хабарламалар әзірге жоқ. Бірінші болып жазыңыз.', counter: (n, max) => `${n} / ${max}`,
  sendHint: 'Enter — жіберу', edited: 'өзгертілді', pollNote: 'Жаңа хабарламалар автоматты түрде жүктеледі.', conversationWith: name => `${name}: диалог`, transcript: 'Диалог хабарламалары',
  unreadBadge: n => `${n} оқылмаған`, guestTitle: 'Хабарламалар кіргеннен кейін қолжетімді', startOpenLabel: 'Қатысушыны таңдаңыз',
  block: 'Бұғаттау', unblock: 'Бұғаттан шығару', blockTitle: n => `Қатысушыны бұғаттау керек пе? (${n})`, blockBody: n => `Бұғаттау әрекет еткенше бір-біріңізге жеке хабар жаза алмайсыз. ${n} бұғаттау туралы хабарлама алмайды.`, blockConfirm: 'Бұғаттау', keep: 'Өзгертпеу', close: 'Жабу',
  blockedByMe: n => `Сіз бұл қатысушыны (${n}) бұғаттадыңыз. Бұл әңгімеде хабар жіберу қолжетімсіз.`, deliveryBlocked: 'Сервер хабарды қабылдамады: қатысушылардың бірі хат алмасуды шектеген.', composerBlocked: 'Жіберу қолжетімсіз',
};
const en: Copy = {
  inbox: 'Conversations', inboxCount: n => `Conversations · ${n}`, unreadTotal: n => `Unread: ${n}`, you: 'You: ',
  today: 'Today', yesterday: 'Yesterday', noMessages: 'No messages yet. Write the first one.', counter: (n, max) => `${n} / ${max}`,
  sendHint: 'Enter to send', edited: 'edited', pollNote: 'New messages load automatically.', conversationWith: name => `Conversation with ${name}`, transcript: 'Conversation messages',
  unreadBadge: n => `${n} unread`, guestTitle: 'Messages are available after sign-in', startOpenLabel: 'Choose a collaborator',
  block: 'Block', unblock: 'Unblock', blockTitle: n => `Block ${n}?`, blockBody: n => `Neither of you will be able to send direct messages while the block is in place. ${n} is not notified.`, blockConfirm: 'Block', keep: 'Keep as is', close: 'Close',
  blockedByMe: n => `You blocked ${n}. Sending messages in this conversation is unavailable.`, deliveryBlocked: 'The server did not accept the message: one of you has restricted messaging.', composerBlocked: 'Sending unavailable',
};

export const CHAT_COPY: Record<Language, Copy> = { ru, kk, en };
export type ChatV12Copy = Copy;
