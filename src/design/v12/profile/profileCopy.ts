import type { Language } from '../../../types';

/**
 * V12-only strings for Profile, Statistics and Leaderboard. Field labels, validation, notices, errors
 * and leaderboard disclosure come from the legacy components through their controllers.
 */
type Copy = {
  eyebrow: string; tabsLabel: string; tabProfile: string; tabStats: string; tabDiscover: string;
  guestTitle: string; signIn: string; loading: string; loadFailed: string;
  about: string; details: string; noBio: string; level: (n: number) => string; xp: (n: number) => string; openStats: string;
  editTitle: string; taxonomiesLoading: string; bioCounter: (n: number) => string; identityFields: string; privacyFields: string; focusFields: string;
  completionValue: (done: number, total: number) => string; settingsHint: string; preferredLang: string; invitations: string; directMessages: string; autosave: string;
  account: string; openPortfolio: string;
  statsTitle: string; statsIntro: string; statsLoading: string; statsError: string; levelTitle: string; levelValue: (n: number) => string; levelProgress: (into: number, need: number) => string;
  nextLevel: (n: number) => string; totalXp: string; streak: string; streakLongest: string; lastActive: string; days: (n: number) => string; never: string;
  activity: string; activityNote: string; requests: string; materials: string; patents: string; modules: string; questsDone: string;
  achievements: string; achievementsCount: (earned: number, total: number) => string; earnedOn: (date: string) => string; notEarned: string; noAchievements: string; reward: (xp: number) => string;
  skillXp: string; noSkills: string; questsOnHome: string; openHome: string;
  searchHint: string; searchStart: string; openProfile: string; closeProfile: string; available: string; engineer: string; results: (n: number) => string; anyDiscipline: string; anySkill: string;
  lbEyebrow: string; demoBadge: string; demoTitle: string; demoCaption: string; demoRow: string; yourAccount: string; realData: string; rank: string; engineer2: string; university: string;
  level2: string; streak2: string; lbGuest: string; lbGuestAction: string; noFilters: string;
};

const ru: Copy = {
  eyebrow: 'Аккаунт', tabsLabel: 'Разделы профиля', tabProfile: 'Профиль', tabStats: 'Статистика', tabDiscover: 'Найти инженеров',
  guestTitle: 'Профиль доступен после входа', signIn: 'Войти', loading: 'Загружаем профиль…', loadFailed: 'Не удалось загрузить профиль. Обновите страницу и попробуйте снова.',
  about: 'О себе', details: 'Сведения', noBio: 'Описание профиля пока не добавлено.', level: n => `Уровень ${n}`, xp: n => `${n} XP`, openStats: 'Подробная статистика',
  editTitle: 'Редактирование профиля', taxonomiesLoading: 'Загружаем справочники навыков…', bioCounter: n => `${n} / 2000`, identityFields: 'Основные данные', privacyFields: 'Видимость и доступность', focusFields: 'Навыки, инструменты и интересы',
  completionValue: (d, t) => `${d} из ${t}`, settingsHint: 'Видны только вам. Изменения сохраняются сразу.', preferredLang: 'Предпочитаемый язык', invitations: 'Приглашения в проекты', directMessages: 'Личные сообщения', autosave: 'Прогресс автоматически сохраняется в вашем аккаунте Engineerus.',
  account: 'Аккаунт', openPortfolio: 'Открыть портфолио',
  statsTitle: 'Статистика аккаунта', statsIntro: 'Данные вашего аккаунта Engineerus: опыт, уровень, серия и полученные достижения.', statsLoading: 'Загружаем статистику…', statsError: 'Не удалось загрузить игровую статистику. Обновите страницу позже.',
  levelTitle: 'Уровень и опыт', levelValue: n => `Уровень ${n}`, levelProgress: (i, n) => `${i} из ${n} XP`, nextLevel: n => `К уровню ${n}`, totalXp: 'Всего опыта',
  streak: 'Текущая серия', streakLongest: 'Лучшая серия', lastActive: 'Последняя активность', days: n => `${n} дн.`, never: 'Ещё не было',
  activity: 'Активность', activityNote: 'Счётчики обращений к модулям из вашего аккаунта.', requests: 'Вопросы ИИ-Тьютору', materials: 'Запросы MaterialSwap', patents: 'Запросы PatentCraft', modules: 'Использовано модулей', questsDone: 'Выполнено квестов',
  achievements: 'Достижения', achievementsCount: (e, t) => `Получено ${e} из ${t}`, earnedOn: d => `Получено ${d}`, notEarned: 'Ещё не получено', noAchievements: 'Достижения пока не определены.', reward: x => `+${x} XP`,
  skillXp: 'Опыт по навыкам', noSkills: 'Опыт по навыкам появится после первых заданий.', questsOnHome: 'Ежедневные и недельные задания и цепочки квестов — на главной странице.', openHome: 'Открыть главную',
  searchHint: 'Укажите имя, направление или навык и нажмите «Найти».', searchStart: 'Поиск ещё не выполнялся.', openProfile: 'Открыть профиль', closeProfile: 'Закрыть профиль', available: 'Доступен для проектов', engineer: 'Инженер', results: n => `Найдено на странице: ${n}`, anyDiscipline: 'Все направления', anySkill: 'Все навыки',
  lbEyebrow: 'Рейтинг', demoBadge: 'Демо', demoTitle: 'Пример рейтинга', demoCaption: 'Пример рейтинга — демонстрационные данные, не реальные участники', demoRow: 'Пример', yourAccount: 'Ваш аккаунт', realData: 'Данные аккаунта', rank: 'Место', engineer2: 'Инженер', university: 'Университет',
  level2: 'Уровень', streak2: 'Серия', lbGuest: 'Войдите, чтобы видеть статистику своего аккаунта.', lbGuestAction: 'Войти', noFilters: 'Фильтры и периоды пока не поддерживаются: реальный рейтинг не рассчитывается.',
};
const kk: Copy = {
  eyebrow: 'Аккаунт', tabsLabel: 'Профиль бөлімдері', tabProfile: 'Профиль', tabStats: 'Статистика', tabDiscover: 'Инженерлерді табу',
  guestTitle: 'Профиль кіргеннен кейін қолжетімді', signIn: 'Кіру', loading: 'Профиль жүктелуде…', loadFailed: 'Профиль жүктелмеді. Бетті жаңартып, қайталап көріңіз.',
  about: 'Өзім туралы', details: 'Мәліметтер', noBio: 'Профиль сипаттамасы әлі қосылмаған.', level: n => `${n}-деңгей`, xp: n => `${n} XP`, openStats: 'Толық статистика',
  editTitle: 'Профильді өзгерту', taxonomiesLoading: 'Дағдылар анықтамалығы жүктелуде…', bioCounter: n => `${n} / 2000`, identityFields: 'Негізгі деректер', privacyFields: 'Көріну және қолжетімділік', focusFields: 'Дағдылар, құралдар және қызығушылықтар',
  completionValue: (d, t) => `${t} ішінен ${d}`, settingsHint: 'Тек сізге көрінеді. Өзгерістер бірден сақталады.', preferredLang: 'Қалаулы тіл', invitations: 'Жоба шақырулары', directMessages: 'Жеке хабарламалар', autosave: 'Прогресс Engineerus аккаунтыңызда автоматты түрде сақталады.',
  account: 'Аккаунт', openPortfolio: 'Портфолионы ашу',
  statsTitle: 'Аккаунт статистикасы', statsIntro: 'Engineerus аккаунтыңыздың деректері: тәжірибе, деңгей, серия және алынған жетістіктер.', statsLoading: 'Статистика жүктелуде…', statsError: 'Ойын статистикасы жүктелмеді. Бетті кейінірек жаңартыңыз.',
  levelTitle: 'Деңгей және тәжірибе', levelValue: n => `${n}-деңгей`, levelProgress: (i, n) => `${n} XP ішінен ${i}`, nextLevel: n => `${n}-деңгейге дейін`, totalXp: 'Жалпы тәжірибе',
  streak: 'Ағымдағы серия', streakLongest: 'Үздік серия', lastActive: 'Соңғы белсенділік', days: n => `${n} күн`, never: 'Әлі болмаған',
  activity: 'Белсенділік', activityNote: 'Аккаунтыңыздағы модульдерге жүгіну есептегіштері.', requests: 'ЖИ-Тьюторға сұрақтар', materials: 'MaterialSwap сұраулары', patents: 'PatentCraft сұраулары', modules: 'Қолданылған модульдер', questsDone: 'Орындалған квесттер',
  achievements: 'Жетістіктер', achievementsCount: (e, t) => `${t} ішінен ${e} алынды`, earnedOn: d => `Алынды: ${d}`, notEarned: 'Әлі алынбаған', noAchievements: 'Жетістіктер әлі анықталмаған.', reward: x => `+${x} XP`,
  skillXp: 'Дағдылар бойынша тәжірибе', noSkills: 'Дағдылар бойынша тәжірибе алғашқы тапсырмалардан кейін пайда болады.', questsOnHome: 'Күнделікті және апталық тапсырмалар мен квест тізбектері — басты бетте.', openHome: 'Басты бетті ашу',
  searchHint: 'Атын, бағытын немесе дағдысын көрсетіп, «Іздеу» батырмасын басыңыз.', searchStart: 'Іздеу әлі орындалмаған.', openProfile: 'Профильді ашу', closeProfile: 'Профильді жабу', available: 'Жобаларға қолжетімді', engineer: 'Инженер', results: n => `Беттегі нәтиже: ${n}`, anyDiscipline: 'Барлық бағыттар', anySkill: 'Барлық дағдылар',
  lbEyebrow: 'Рейтинг', demoBadge: 'Демо', demoTitle: 'Рейтинг үлгісі', demoCaption: 'Рейтинг үлгісі — демонстрациялық деректер, нақты қатысушылар емес', demoRow: 'Үлгі', yourAccount: 'Сіздің аккаунтыңыз', realData: 'Аккаунт деректері', rank: 'Орын', engineer2: 'Инженер', university: 'Университет',
  level2: 'Деңгей', streak2: 'Серия', lbGuest: 'Аккаунт статистикасын көру үшін кіріңіз.', lbGuestAction: 'Кіру', noFilters: 'Сүзгілер мен кезеңдер әзірге қолдау көрсетілмейді: нақты рейтинг есептелмейді.',
};
const en: Copy = {
  eyebrow: 'Account', tabsLabel: 'Profile sections', tabProfile: 'Profile', tabStats: 'Statistics', tabDiscover: 'Find engineers',
  guestTitle: 'Your profile is available after sign-in', signIn: 'Sign in', loading: 'Loading profile…', loadFailed: 'The profile could not be loaded. Refresh the page and try again.',
  about: 'About', details: 'Details', noBio: 'No profile bio yet.', level: n => `Level ${n}`, xp: n => `${n} XP`, openStats: 'Detailed statistics',
  editTitle: 'Edit profile', taxonomiesLoading: 'Loading skill lists…', bioCounter: n => `${n} / 2000`, identityFields: 'Basics', privacyFields: 'Visibility and availability', focusFields: 'Skills, tools and interests',
  completionValue: (d, t) => `${d} of ${t}`, settingsHint: 'Visible only to you. Changes save immediately.', preferredLang: 'Preferred language', invitations: 'Project invitations', directMessages: 'Direct messages', autosave: 'Progress is saved automatically to your Engineerus account.',
  account: 'Account', openPortfolio: 'Open portfolio',
  statsTitle: 'Account statistics', statsIntro: 'Data from your Engineerus account: experience, level, streak and earned achievements.', statsLoading: 'Loading statistics…', statsError: 'Game statistics could not be loaded. Refresh the page later.',
  levelTitle: 'Level and experience', levelValue: n => `Level ${n}`, levelProgress: (i, n) => `${i} of ${n} XP`, nextLevel: n => `Towards level ${n}`, totalXp: 'Total experience',
  streak: 'Current streak', streakLongest: 'Longest streak', lastActive: 'Last activity', days: n => `${n} ${n === 1 ? 'day' : 'days'}`, never: 'Not yet',
  activity: 'Activity', activityNote: 'Module usage counters from your account.', requests: 'AI Tutor questions', materials: 'MaterialSwap requests', patents: 'PatentCraft requests', modules: 'Modules used', questsDone: 'Quests completed',
  achievements: 'Achievements', achievementsCount: (e, t) => `${e} of ${t} earned`, earnedOn: d => `Earned ${d}`, notEarned: 'Not earned yet', noAchievements: 'No achievements are defined yet.', reward: x => `+${x} XP`,
  skillXp: 'Skill experience', noSkills: 'Skill experience appears after your first tasks.', questsOnHome: 'Daily and weekly quests and quest chains are on the Home page.', openHome: 'Open Home',
  searchHint: 'Enter a name, discipline or skill and press Search.', searchStart: 'No search yet.', openProfile: 'Open profile', closeProfile: 'Close profile', available: 'Available for projects', engineer: 'Engineer', results: n => `Results on this page: ${n}`, anyDiscipline: 'All disciplines', anySkill: 'All skills',
  lbEyebrow: 'Ranking', demoBadge: 'Demo', demoTitle: 'Example ranking', demoCaption: 'Example ranking — demonstration data, not real participants', demoRow: 'Example', yourAccount: 'Your account', realData: 'Account data', rank: 'Rank', engineer2: 'Engineer', university: 'University',
  level2: 'Level', streak2: 'Streak', lbGuest: 'Sign in to see your account statistics.', lbGuestAction: 'Sign in', noFilters: 'Filters and periods are not supported yet: a real ranking is not calculated.',
};

export const PROFILE_V12_COPY: Record<Language, Copy> = { ru, kk, en };
export type ProfileV12Copy = Copy;
