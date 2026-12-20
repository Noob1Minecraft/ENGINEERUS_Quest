import type { Language } from '../../../types';

/**
 * V12-only strings for the Admin panel. Panel copy (titles, actions, errors, statuses) comes from AdminTab
 * through the controller; the access-state texts repeat App's legacy texts verbatim.
 */
type Copy = {
  gateGuestTitle: string; gateGuestBody: string; signIn: string; gateLoading: string; gateErrorTitle: string; retry: string;
  gateDeniedTitle: string; gateDeniedBody: string; serverNote: string;
  tabsLabel: string; latest: (n: number) => string; inbox: string; detail: string; submitter: string; noName: string;
  ratingValue: (n: number) => string; grantedOn: (date: string) => string; adminsCount: (n: number) => string; searchHint: string;
  revokeBody: (name: string) => string; revokeServer: string; cancel: string; close: string; you: string; isAdmin: string;
  grantTitle: string; grantBody: (name: string) => string;
  categories: Record<string, string>; areas: Record<string, string>;
};

const ru: Copy = {
  gateGuestTitle: 'Войдите в аккаунт', gateGuestBody: 'Административная панель доступна только после входа.', signIn: 'Войти', gateLoading: 'Проверяем доступ…',
  gateErrorTitle: 'Не удалось проверить доступ', retry: 'Повторить', gateDeniedTitle: 'Нет доступа', gateDeniedBody: 'Для этого раздела нужна роль администратора.',
  serverNote: 'Доступ проверяется сервером при каждом запросе.',
  tabsLabel: 'Разделы администрирования', latest: n => `Последние отзывы: ${n} (показываются не более 25)`, inbox: 'Входящие отзывы', detail: 'Отзыв', submitter: 'Автор', noName: 'Инженер',
  ratingValue: n => `${n} / 5`, grantedOn: d => `Назначен ${d}`, adminsCount: n => `Администраторы · ${n}`, searchHint: 'Не меньше 2 символов. Поиск по имени и username.',
  revokeBody: name => `${name} потеряет доступ к административной панели.`, revokeServer: 'Сервер не позволит удалить последнего администратора.', cancel: 'Отмена', close: 'Закрыть', you: 'Вы', isAdmin: 'Администратор',
  grantTitle: 'Назначить администратором?', grantBody: name => `${name} получит доступ к административной панели: отзывам пользователей и управлению администраторами.`,
  categories: { bug: 'Ошибка', confusing_ux: 'Непонятный интерфейс', feature_request: 'Предложение функции', ai_answer_quality: 'Качество ответа ИИ', project_engimatch: 'Projects / EngiMatch', other: 'Другое' },
  areas: { onboarding: 'Знакомство', dashboard: 'Главная', profile: 'Профиль', ai_tutor: 'ИИ-Тьютор', quests: 'Квесты', projects: 'Проекты', engimatch: 'EngiMatch', messages: 'Сообщения', authentication: 'Вход и регистрация', other: 'Другой раздел' },
};
const kk: Copy = {
  gateGuestTitle: 'Аккаунтқа кіріңіз', gateGuestBody: 'Әкімшілік панельге кіру үшін аккаунтқа кіріңіз.', signIn: 'Кіру', gateLoading: 'Қолжетімділік тексерілуде…',
  gateErrorTitle: 'Қолжетімділікті тексеру мүмкін болмады', retry: 'Қайталау', gateDeniedTitle: 'Қолжетімділік жоқ', gateDeniedBody: 'Бұл бөлім үшін әкімші рөлі қажет.',
  serverNote: 'Қолжетімділікті сервер әр сұрау кезінде тексереді.',
  tabsLabel: 'Әкімшілендіру бөлімдері', latest: n => `Соңғы пікірлер: ${n} (25-тен аспайды)`, inbox: 'Келген пікірлер', detail: 'Пікір', submitter: 'Авторы', noName: 'Инженер',
  ratingValue: n => `${n} / 5`, grantedOn: d => `Тағайындалды: ${d}`, adminsCount: n => `Әкімшілер · ${n}`, searchHint: 'Кемінде 2 таңба. Аты және username бойынша іздеу.',
  revokeBody: name => `${name} әкімшілік панельге қолжетімділігін жоғалтады.`, revokeServer: 'Сервер соңғы әкімшіні жоюға рұқсат бермейді.', cancel: 'Бас тарту', close: 'Жабу', you: 'Сіз', isAdmin: 'Әкімші',
  grantTitle: 'Әкімші етіп тағайындау керек пе?', grantBody: name => `${name} әкімшілік панельге қол жеткізеді: пайдаланушы пікірлері мен әкімшілерді басқару.`,
  categories: { bug: 'Қате', confusing_ux: 'Түсініксіз интерфейс', feature_request: 'Функция туралы ұсыныс', ai_answer_quality: 'ЖИ жауабының сапасы', project_engimatch: 'Projects / EngiMatch', other: 'Басқа' },
  areas: { onboarding: 'Танысу', dashboard: 'Басты бет', profile: 'Профиль', ai_tutor: 'ЖИ-Тьютор', quests: 'Квесттер', projects: 'Жобалар', engimatch: 'EngiMatch', messages: 'Хабарламалар', authentication: 'Кіру және тіркелу', other: 'Басқа бөлім' },
};
const en: Copy = {
  gateGuestTitle: 'Sign in required', gateGuestBody: 'The admin panel is available only after sign-in.', signIn: 'Sign in', gateLoading: 'Checking access…',
  gateErrorTitle: 'Could not verify access', retry: 'Try again', gateDeniedTitle: 'Access denied', gateDeniedBody: 'An administrator role is required for this area.',
  serverNote: 'The server checks access on every request.',
  tabsLabel: 'Administration sections', latest: n => `Latest feedback: ${n} (up to 25 shown)`, inbox: 'Incoming feedback', detail: 'Feedback', submitter: 'Submitted by', noName: 'Engineer',
  ratingValue: n => `${n} / 5`, grantedOn: d => `Granted ${d}`, adminsCount: n => `Administrators · ${n}`, searchHint: 'At least 2 characters. Searches names and usernames.',
  revokeBody: name => `${name} will lose access to the admin panel.`, revokeServer: 'The server does not allow removing the last administrator.', cancel: 'Cancel', close: 'Close', you: 'You', isAdmin: 'Administrator',
  grantTitle: 'Make this user an administrator?', grantBody: name => `${name} will get access to the admin panel: user feedback and administrator management.`,
  categories: { bug: 'Bug', confusing_ux: 'Confusing UX', feature_request: 'Feature request', ai_answer_quality: 'AI answer quality', project_engimatch: 'Projects / EngiMatch', other: 'Other' },
  areas: { onboarding: 'Onboarding', dashboard: 'Dashboard', profile: 'Profile', ai_tutor: 'AI Tutor', quests: 'Quests', projects: 'Projects', engimatch: 'EngiMatch', messages: 'Messages', authentication: 'Authentication', other: 'Other area' },
};

export const ADMIN_COPY: Record<Language, Copy> = { ru, kk, en };
export type AdminV12Copy = Copy;
