import type { Language } from '../../../types';

type Copy = {
  eyebrow: string; title: string; chat: string; saved: string; fullscreen: string; exitFullscreen: string;
  modulesLabel: string; nextMessageIn: (module: string) => string; openEngiMatch: string;
  history: string; historyCount: (n: number) => string; showHistory: string; hideHistory: string; newChat: string; loadOlderChats: string; loadingOlder: string;
  manage: (title: string) => string; rename: string; remove: string; renameTitle: string; titleLabel: string; save: string; cancel: string;
  deleteTitle: string; deleteBody: string; confirmDelete: string; close: string; conversationModule: string; untitledSession: string;
  guestTitle: string; guestBody: string; signIn: string; guestHistory: string;
  loadOlderMessages: string; loadingMessages: string; thinking: string; welcomeTitle: string; welcomeBody: string; suggestions: (module: string) => string;
  you: string; tutor: string; sending: string; notConfirmed: string; copy: string; copied: string; saveSolution: string; savedSolution: string; offTopic: string;
  composerLabel: string; placeholder: string; send: string; sendHint: string; removeAttachment: (name: string) => string; retry: string; demoNote: string;
  savedSearch: string; savedSearchPlaceholder: string; savedFilter: string; all: string; clearAll: string; clearAllBody: string; savedEmptyTitle: string; savedEmptyBody: string; askTutor: string;
  noMatchTitle: string; noMatchBody: string; download: string; deleteSaved: string; question: string;
  chatShort: string; savedShort: string; savedTitle: string; savedStorage: (days: number, max: number) => string; savedGuest: string; savedCount: (shown: number, total: number) => string;
  resetFilters: string; expand: string; collapse: string; downloadShort: string; deleteShort: string; deleteNoteTitle: string; deleteNoteBody: string; today: string; moduleDivider: (module: string) => string; welcomeModule: (module: string) => string; transcriptLabel: string;
  guidedLabel: string; guidedHelp: string; guidedCheck: string; sendsTo: (module: string) => string; changeModule: string;
  replyFrom: (module: string, time: string) => string; yourMessage: (time: string) => string; retryHint: string;
};

const ru: Copy = {
  savedTitle: 'Сохранённые решения', savedStorage: (d, m) => `Хранятся только на этом устройстве: до ${d} дней, не более ${m} решений.`, savedGuest: 'Без входа сохранённые решения не переживут перезагрузку страницы.', savedCount: (s, n) => s === n ? `Решений: ${n}` : `Показано ${s} из ${n}`,
  resetFilters: 'Сбросить фильтры', expand: 'Показать полностью', collapse: 'Свернуть', downloadShort: 'Скачать .txt', deleteShort: 'Удалить', deleteNoteTitle: 'Удалить сохранённое решение?', deleteNoteBody: 'Решения хранятся только на этом устройстве, поэтому восстановить его будет нельзя.',
  chatShort: 'Чат', savedShort: 'Сохранённые',
  today: 'Сегодня', moduleDivider: m => `Модуль: ${m}`, welcomeModule: m => `Опишите задачу и исходные данные — ответит модуль ${m}.`, transcriptLabel: 'Сообщения беседы',
  guidedLabel: 'Продолжить с тьютором', guidedHelp: 'Кнопка отправляет этот текст в текущую беседу.', guidedCheck: 'Проверить моё решение…', sendsTo: m => `Отправка в ${m}`, changeModule: 'Сменить модуль',
  replyFrom: (m, time) => `Ответ ${m}, ${time}`, yourMessage: time => `Ваше сообщение, ${time}`, retryHint: 'Повторная отправка использует тот же запрос, дубликат не создаётся.',
  eyebrow: 'Инженерная среда', title: 'ИИ-Тьютор', chat: 'Инженерный чат', saved: 'Сохранённые', fullscreen: 'Полноэкранный режим', exitFullscreen: 'Выйти из полноэкранного режима',
  modulesLabel: 'Инженерный модуль', nextMessageIn: m => `Следующее сообщение будет отправлено в модуль ${m}.`, openEngiMatch: 'Открыть раздел EngiMatch',
  history: 'История', historyCount: n => `Беседы · ${n}`, showHistory: 'Показать историю бесед', hideHistory: 'Скрыть историю бесед', newChat: 'Новый чат', loadOlderChats: 'Загрузить старые чаты', loadingOlder: 'Загрузка…',
  manage: t => `Управление чатом: ${t}`, rename: 'Переименовать', remove: 'Удалить чат', renameTitle: 'Переименовать чат', titleLabel: 'Название чата', save: 'Сохранить', cancel: 'Отмена',
  deleteTitle: 'Удалить этот чат?', deleteBody: 'Чат и его сообщения будут удалены безвозвратно. Прикреплённые документы и изображения останутся в библиотеке.', confirmDelete: 'Удалить', close: 'Закрыть', conversationModule: 'Модуль беседы', untitledSession: 'Инженерный сеанс',
  guestTitle: 'Беседы не сохраняются без входа', guestBody: 'Войдите, чтобы сохранять историю, черновики и решения в своём аккаунте.', signIn: 'Войти', guestHistory: 'Войдите, чтобы видеть историю бесед.',
  loadOlderMessages: 'Загрузить старые сообщения', loadingMessages: 'Загрузка сообщений…', thinking: 'Проверяю условия и готовлю инженерный ответ…', welcomeTitle: 'С чего начнём?', welcomeBody: 'Опишите задачу и исходные данные. Тьютор подскажет следующий шаг, а не готовый ответ.', suggestions: m => `Подсказки для модуля ${m}`,
  you: 'Вы', tutor: 'Тьютор', sending: 'Сохранение…', notConfirmed: 'Сохранение не подтверждено', copy: 'Копировать', copied: 'Скопировано', saveSolution: 'Сохранить решение', savedSolution: 'Сохранено', offTopic: 'Вне инженерной темы',
  composerLabel: 'Сообщение ИИ-тьютору', placeholder: 'Опишите задачу, исходные данные или инженерный вопрос…', send: 'Отправить', sendHint: 'Enter — отправить, Shift+Enter — новая строка', removeAttachment: n => `Убрать ${n}`, retry: 'Повторить', demoNote: 'Демо',
  savedSearch: 'Поиск по сохранённым', savedSearchPlaceholder: 'Вопрос или текст ответа', savedFilter: 'Модуль', all: 'Все', clearAll: 'Очистить всё', clearAllBody: 'Сохранённые решения хранятся только на этом устройстве. Восстановить их после очистки нельзя.', savedEmptyTitle: 'Нет сохранённых решений', savedEmptyBody: 'Сохраняйте полезные ответы кнопкой «Сохранить решение» в чате. Они хранятся на этом устройстве.', askTutor: 'Задать вопрос ИИ',
  noMatchTitle: 'Ничего не найдено', noMatchBody: 'Измените поисковый запрос или фильтр по модулю.', download: 'Скачать .txt', deleteSaved: 'Удалить из сохранённых', question: 'Вопрос',
};

const kk: Copy = {
  savedTitle: 'Сақталған шешімдер', savedStorage: (d, m) => `Тек осы құрылғыда сақталады: ${d} күнге дейін, ${m} шешімнен аспайды.`, savedGuest: 'Кірмей сақталған шешімдер бетті қайта жүктегенде жойылады.', savedCount: (s, n) => s === n ? `Шешімдер: ${n}` : `${n} ішінен ${s} көрсетілген`,
  resetFilters: 'Сүзгілерді тазалау', expand: 'Толық көрсету', collapse: 'Жию', downloadShort: '.txt жүктеу', deleteShort: 'Жою', deleteNoteTitle: 'Сақталған шешімді жою керек пе?', deleteNoteBody: 'Шешімдер тек осы құрылғыда сақталады, сондықтан оны қалпына келтіру мүмкін болмайды.',
  chatShort: 'Чат', savedShort: 'Сақталған',
  today: 'Бүгін', moduleDivider: m => `Модуль: ${m}`, welcomeModule: m => `Есепті және бастапқы деректерді сипаттаңыз — ${m} модулі жауап береді.`, transcriptLabel: 'Әңгіме хабарлары',
  guidedLabel: 'Тьютормен жалғастыру', guidedHelp: 'Батырма осы мәтінді ағымдағы әңгімеге жібереді.', guidedCheck: 'Шешімімді тексеру…', sendsTo: m => `${m} модуліне жіберу`, changeModule: 'Модульді ауыстыру',
  replyFrom: (m, time) => `${m} жауабы, ${time}`, yourMessage: time => `Сіздің хабарламаңыз, ${time}`, retryHint: 'Қайта жіберу сол сұрауды пайдаланады, көшірме жасалмайды.',
  eyebrow: 'Инженерлік орта', title: 'ЖИ-Тьютор', chat: 'Инженерлік чат', saved: 'Сақталғандар', fullscreen: 'Толық экран режимі', exitFullscreen: 'Толық экраннан шығу',
  modulesLabel: 'Инженерлік модуль', nextMessageIn: m => `Келесі хабарлама ${m} модуліне жіберіледі.`, openEngiMatch: 'EngiMatch бөлімін ашу',
  history: 'Тарих', historyCount: n => `Әңгімелер · ${n}`, showHistory: 'Әңгімелер тарихын көрсету', hideHistory: 'Әңгімелер тарихын жасыру', newChat: 'Жаңа чат', loadOlderChats: 'Ескі чаттарды жүктеу', loadingOlder: 'Жүктелуде…',
  manage: t => `Чатты басқару: ${t}`, rename: 'Атын өзгерту', remove: 'Чатты жою', renameTitle: 'Чат атауын өзгерту', titleLabel: 'Чат атауы', save: 'Сақтау', cancel: 'Бас тарту',
  deleteTitle: 'Чатты жою керек пе?', deleteBody: 'Чат және оның хабарлары біржола жойылады. Тіркелген құжаттар мен суреттер кітапханада қалады.', confirmDelete: 'Жою', close: 'Жабу', conversationModule: 'Әңгіме модулі', untitledSession: 'Инженерлік сеанс',
  guestTitle: 'Кірмей әңгімелер сақталмайды', guestBody: 'Тарихты, жобаларды және шешімдерді аккаунтыңызда сақтау үшін кіріңіз.', signIn: 'Кіру', guestHistory: 'Әңгімелер тарихын көру үшін кіріңіз.',
  loadOlderMessages: 'Ескі хабарларды жүктеу', loadingMessages: 'Хабарлар жүктелуде…', thinking: 'Шарттарды тексеріп, инженерлік жауап дайындап жатырмын…', welcomeTitle: 'Неден бастаймыз?', welcomeBody: 'Есепті және бастапқы деректерді сипаттаңыз. Тьютор дайын жауап емес, келесі қадамды ұсынады.', suggestions: m => `${m} модуліне арналған ұсыныстар`,
  you: 'Сіз', tutor: 'Тьютор', sending: 'Сақталуда…', notConfirmed: 'Сақтау расталмады', copy: 'Көшіру', copied: 'Көшірілді', saveSolution: 'Шешімді сақтау', savedSolution: 'Сақталды', offTopic: 'Инженерлік тақырыптан тыс',
  composerLabel: 'ЖИ-ге хабарлама', placeholder: 'Есепті, бастапқы деректерді немесе инженерлік сұрақты сипаттаңыз…', send: 'Жіберу', sendHint: 'Enter — жіберу, Shift+Enter — жаңа жол', removeAttachment: n => `${n} алып тастау`, retry: 'Қайталау', demoNote: 'Демо',
  savedSearch: 'Сақталғандардан іздеу', savedSearchPlaceholder: 'Сұрақ немесе жауап мәтіні', savedFilter: 'Модуль', all: 'Барлығы', clearAll: 'Барлығын тазалау', clearAllBody: 'Сақталған шешімдер тек осы құрылғыда сақталады. Тазалағаннан кейін оларды қалпына келтіру мүмкін емес.', savedEmptyTitle: 'Сақталған шешімдер жоқ', savedEmptyBody: 'Пайдалы жауаптарды чаттағы «Шешімді сақтау» батырмасымен сақтаңыз. Олар осы құрылғыда сақталады.', askTutor: 'ЖИ-ге сұрақ қою',
  noMatchTitle: 'Ештеңе табылмады', noMatchBody: 'Іздеу сұрауын немесе модуль сүзгісін өзгертіңіз.', download: '.txt жүктеу', deleteSaved: 'Сақталғандардан жою', question: 'Сұрақ',
};

const en: Copy = {
  savedTitle: 'Saved solutions', savedStorage: (d, m) => `Stored on this device only: up to ${d} days, at most ${m} solutions.`, savedGuest: 'Without signing in, saved solutions do not survive a page reload.', savedCount: (s, n) => s === n ? `Solutions: ${n}` : `Showing ${s} of ${n}`,
  resetFilters: 'Reset filters', expand: 'Show in full', collapse: 'Collapse', downloadShort: 'Download .txt', deleteShort: 'Delete', deleteNoteTitle: 'Delete this saved solution?', deleteNoteBody: 'Saved solutions are stored only on this device, so it cannot be restored.',
  chatShort: 'Chat', savedShort: 'Saved',
  today: 'Today', moduleDivider: m => `Module: ${m}`, welcomeModule: m => `Describe the problem and the given data — ${m} will answer.`, transcriptLabel: 'Conversation messages',
  guidedLabel: 'Continue with the Tutor', guidedHelp: 'Each button sends its text to this conversation.', guidedCheck: 'Check my solution…', sendsTo: m => `Sends to ${m}`, changeModule: 'Change module',
  replyFrom: (m, time) => `${m} reply, ${time}`, yourMessage: time => `Your message, ${time}`, retryHint: 'Retrying reuses the same request, so no duplicate is created.',
  eyebrow: 'Engineering workspace', title: 'AI Tutor', chat: 'Engineering chat', saved: 'Saved', fullscreen: 'Full screen', exitFullscreen: 'Exit full screen',
  modulesLabel: 'Engineering module', nextMessageIn: m => `Your next message goes to ${m}.`, openEngiMatch: 'Open the EngiMatch section',
  history: 'History', historyCount: n => `Conversations · ${n}`, showHistory: 'Show conversation history', hideHistory: 'Hide conversation history', newChat: 'New chat', loadOlderChats: 'Load older chats', loadingOlder: 'Loading…',
  manage: t => `Manage chat: ${t}`, rename: 'Rename', remove: 'Delete chat', renameTitle: 'Rename chat', titleLabel: 'Chat title', save: 'Save', cancel: 'Cancel',
  deleteTitle: 'Delete this chat?', deleteBody: 'The chat and its messages will be permanently removed. Attached documents and images will remain in your library.', confirmDelete: 'Delete', close: 'Close', conversationModule: 'Conversation module', untitledSession: 'Engineering session',
  guestTitle: 'Conversations are not saved without signing in', guestBody: 'Sign in to keep history, drafts and solutions in your account.', signIn: 'Sign in', guestHistory: 'Sign in to see your conversation history.',
  loadOlderMessages: 'Load older messages', loadingMessages: 'Loading messages…', thinking: 'Checking the given conditions and preparing an engineering answer…', welcomeTitle: 'Where shall we start?', welcomeBody: 'Describe the problem and the given data. The Tutor suggests the next step, not the final answer.', suggestions: m => `Suggestions for ${m}`,
  you: 'You', tutor: 'Tutor', sending: 'Saving…', notConfirmed: 'Save not confirmed', copy: 'Copy', copied: 'Copied', saveSolution: 'Save solution', savedSolution: 'Saved', offTopic: 'Outside engineering',
  composerLabel: 'Message AI Tutor', placeholder: 'Describe the problem, given data, or engineering question…', send: 'Send', sendHint: 'Enter to send, Shift+Enter for a new line', removeAttachment: n => `Remove ${n}`, retry: 'Retry', demoNote: 'Demo',
  savedSearch: 'Search saved', savedSearchPlaceholder: 'Question or answer text', savedFilter: 'Module', all: 'All', clearAll: 'Clear all', clearAllBody: 'Saved solutions are stored only on this device. They cannot be restored after clearing.', savedEmptyTitle: 'No saved solutions yet', savedEmptyBody: 'Save useful answers with “Save solution” in the chat. They are stored on this device.', askTutor: 'Ask the AI',
  noMatchTitle: 'Nothing found', noMatchBody: 'Change the search text or the module filter.', download: 'Download .txt', deleteSaved: 'Remove from saved', question: 'Question',
};

export const TUTOR_COPY: Record<Language, Copy> = { ru, kk, en };
export type TutorCopy = Copy;

/**
 * Guided follow-ups for the TUTOR AI module. These are ordinary learner messages, sent through the
 * existing send handler. Each phrase is one the server's tutor task router already recognises as a
 * follow-up to the current task (tests/fixtures/v12-tutor.cases.tsx checks them against planTutoring).
 * `check` is a prefix placed in the composer: the learner adds their own work before sending.
 * Deliberately absent: a "show the full solution" control (the hint-first policy stays server-led).
 */
export const GUIDED_PHRASES: Record<Language, { hint: string; step: string; simpler: string; check: string }> = {
  ru: { hint: 'Дай подсказку', step: 'Покажи следующий шаг', simpler: 'Объясни проще', check: 'Проверь моё решение: ' },
  kk: { hint: 'Ишара', step: 'Келесі қадамды көрсет', simpler: 'Толығырақ түсіндір', check: 'Шешімімді тексер: ' },
  en: { hint: 'Give me a hint', step: 'Show the next step', simpler: 'Explain simpler', check: 'Check my solution: ' },
};
