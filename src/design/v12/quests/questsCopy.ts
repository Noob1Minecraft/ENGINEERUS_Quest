import type { Language } from '../../../types';

type Copy = {
  title: string; subtitle: string; guestTitle: string; guestBody: string; signIn: string;
  completedOf: (done: number, total: number) => string; totalXp: string; level: string; streak: string; days: string; questsDone: string; toLevel: (level: number) => string;
  filterLabel: string; filters: { all: string; open: string; completed: string };
  status: { completed: string; claimable: string; active: string; available: string; signin: string };
  actions: { first_contact: string; material_scout: string; module_explorer: string; xp_hunter: string; claim: (xp: number) => string; signIn: string; openTutor: string };
  claiming: string; claimError: string; claimed: string;
  hints: { first_contact: string; material_scout: string; module_explorer: (n: number) => string; xp_hunter: (n: number) => string; streak_master: (n: number) => string; other: string };
  units: { xp: string; days: string; modules: string }; progressLabel: string; reward: string;
  catalogue: string; catalogueHint: string; daily: string; weekly: string; recurring: string; recurringHint: string;
  chains: string; chainSteps: (done: number, total: number) => string; chainStatus: { complete: string; current: string; upcoming: string };
  achievements: string; achievementsHint: (earned: number, total: number) => string; earned: string; locked: string; skills: string;
  loading: string; catalogueError: string; catalogueErrorBody: string; emptyCatalogue: string; emptyCatalogueBody: string;
  emptyOpen: string; emptyCompleted: string; gamificationError: string; gamificationEmpty: string; signInForProgress: string;
  completedOn: string; inProgress: string;
};

const ru: Copy = {
  title: 'Квесты', subtitle: 'Выполняйте настоящие действия в Engineerus Quest и получайте XP и награды.',
  guestTitle: 'Войдите, чтобы отслеживать квесты', guestBody: 'Прогресс, XP и награды сохраняются в вашем аккаунте. Открыть ИИ-Тьютор можно и без входа.', signIn: 'Войти или создать аккаунт',
  completedOf: (d, t) => `Выполнено ${d} из ${t}`, totalXp: 'Всего XP', level: 'Уровень', streak: 'Серия дней', days: 'дн.', questsDone: 'Квестов выполнено', toLevel: l => `До уровня ${l}`,
  filterLabel: 'Показать квесты', filters: { all: 'Все', open: 'Открытые', completed: 'Выполненные' },
  status: { completed: 'Выполнен', claimable: 'Награда готова', active: 'В процессе', available: 'Доступен', signin: 'Нужен вход' },
  actions: { first_contact: 'Задать вопрос ИИ-Тьютору', material_scout: 'Открыть MaterialSwap', module_explorer: 'Попробовать модули', xp_hunter: 'Заработать XP', claim: xp => `Забрать награду (+${xp} XP)`, signIn: 'Войти, чтобы получить', openTutor: 'Открыть ИИ-Тьютор' },
  claiming: 'Получаем награду…', claimError: 'Не удалось получить награду. Попробуйте ещё раз.', claimed: 'Награда получена',
  hints: {
    first_contact: 'Задайте ИИ-Тьютору первый вопрос — квест засчитается автоматически.',
    material_scout: 'Сделайте запрос на подбор материала в режиме MaterialSwap.',
    module_explorer: n => `Задайте хотя бы по одному вопросу в каждом из 5 режимов ИИ-Тьютора. Использовано режимов: ${n} из 5.`,
    xp_hunter: n => `Наберите 100 XP, задавая вопросы ИИ-Тьютору. Сейчас: ${n} XP.`,
    streak_master: n => `Заходите на платформу 3 дня подряд. Текущая серия: ${n} дн.`,
    other: 'Награду можно получить сразу.',
  },
  units: { xp: 'XP', days: 'дн.', modules: 'режимов' }, progressLabel: 'Прогресс квеста', reward: 'Награда',
  catalogue: 'Основные квесты', catalogueHint: 'Разовые задания. Квесты в ИИ-Тьюторе засчитываются автоматически.',
  daily: 'Ежедневный', weekly: 'Недельный', recurring: 'Ежедневные и недельные', recurringHint: 'Обновляются автоматически. Прогресс считает сервер.',
  chains: 'Учебные цепочки', chainSteps: (d, t) => `${d} из ${t} шагов`, chainStatus: { complete: 'выполнен', current: 'следующий шаг', upcoming: 'впереди' },
  achievements: 'Достижения', achievementsHint: (e, t) => `Получено ${e} из ${t}`, earned: 'Получено', locked: 'Пока не получено', skills: 'Навыки',
  loading: 'Загружаем квесты…', catalogueError: 'Не удалось загрузить квесты', catalogueErrorBody: 'Данные аккаунта недоступны. Обновите страницу немного позже — ваш прогресс не потерян.',
  emptyCatalogue: 'Квестов пока нет', emptyCatalogueBody: 'Новые квесты появятся здесь.', emptyOpen: 'Все квесты выполнены', emptyCompleted: 'Выполненных квестов пока нет',
  gamificationError: 'Не удалось загрузить ежедневные квесты и достижения.', gamificationEmpty: 'Появится после первой учебной активности.', signInForProgress: 'Войдите, чтобы видеть ежедневные квесты, цепочки и достижения.',
  completedOn: 'Выполнен', inProgress: 'В процессе',
};

const kk: Copy = {
  title: 'Квесттер', subtitle: 'Engineerus Quest-те нақты әрекеттер жасап, XP пен марапаттар алыңыз.',
  guestTitle: 'Квесттерді бақылау үшін кіріңіз', guestBody: 'Прогресс, XP және марапаттар аккаунтыңызда сақталады. ЖИ-Тьюторды кірмей-ақ ашуға болады.', signIn: 'Кіру немесе аккаунт ашу',
  completedOf: (d, t) => `${t} квесттің ${d}-і орындалды`, totalXp: 'Барлық XP', level: 'Деңгей', streak: 'Күндер сериясы', days: 'күн', questsDone: 'Орындалған квест', toLevel: l => `${l}-деңгейге дейін`,
  filterLabel: 'Квесттерді көрсету', filters: { all: 'Барлығы', open: 'Ашық', completed: 'Орындалған' },
  status: { completed: 'Орындалды', claimable: 'Марапат дайын', active: 'Орындалуда', available: 'Қолжетімді', signin: 'Кіру қажет' },
  actions: { first_contact: 'ЖИ-Тьюторға сұрақ қою', material_scout: 'MaterialSwap ашу', module_explorer: 'Режимдерді көру', xp_hunter: 'XP жинау', claim: xp => `Марапатты алу (+${xp} XP)`, signIn: 'Алу үшін кіру', openTutor: 'ЖИ-Тьюторды ашу' },
  claiming: 'Марапат алынуда…', claimError: 'Марапатты алу мүмкін болмады. Қайталап көріңіз.', claimed: 'Марапат алынды',
  hints: {
    first_contact: 'ЖИ-Тьюторға алғашқы сұрағыңызды қойыңыз — квест автоматты түрде есептеледі.',
    material_scout: 'MaterialSwap режимінде материал таңдауға сұрау жасаңыз.',
    module_explorer: n => `ЖИ-Тьютордың 5 режимінің әрқайсысында кемінде бір сұрақ қойыңыз. Қолданылған режимдер: 5-тен ${n}.`,
    xp_hunter: n => `ЖИ-Тьюторға сұрақ қойып, 100 XP жинаңыз. Қазір: ${n} XP.`,
    streak_master: n => `Платформаға 3 күн қатарынан кіріңіз. Қазіргі серия: ${n} күн.`,
    other: 'Марапатты бірден алуға болады.',
  },
  units: { xp: 'XP', days: 'күн', modules: 'режим' }, progressLabel: 'Квест прогресі', reward: 'Марапат',
  catalogue: 'Негізгі квесттер', catalogueHint: 'Бір реттік тапсырмалар. ЖИ-Тьютордағы квесттер автоматты түрде есептеледі.',
  daily: 'Күнделікті', weekly: 'Апталық', recurring: 'Күнделікті және апталық', recurringHint: 'Автоматты түрде жаңарады. Прогресті сервер есептейді.',
  chains: 'Оқу тізбектері', chainSteps: (d, t) => `${t} қадамның ${d}-і`, chainStatus: { complete: 'орындалды', current: 'келесі қадам', upcoming: 'алда' },
  achievements: 'Жетістіктер', achievementsHint: (e, t) => `${t} жетістіктің ${e}-і алынды`, earned: 'Алынды', locked: 'Әлі алынбаған', skills: 'Дағдылар',
  loading: 'Квесттер жүктелуде…', catalogueError: 'Квесттерді жүктеу мүмкін болмады', catalogueErrorBody: 'Аккаунт деректері қолжетімсіз. Бетті сәлден кейін жаңартыңыз — прогресіңіз жоғалған жоқ.',
  emptyCatalogue: 'Әзірге квесттер жоқ', emptyCatalogueBody: 'Жаңа квесттер осында пайда болады.', emptyOpen: 'Барлық квесттер орындалды', emptyCompleted: 'Орындалған квесттер әлі жоқ',
  gamificationError: 'Күнделікті квесттер мен жетістіктерді жүктеу мүмкін болмады.', gamificationEmpty: 'Алғашқы оқу белсенділігінен кейін пайда болады.', signInForProgress: 'Күнделікті квесттерді, тізбектерді және жетістіктерді көру үшін кіріңіз.',
  completedOn: 'Орындалды', inProgress: 'Орындалуда',
};

const en: Copy = {
  title: 'Quests', subtitle: 'Take real actions in Engineerus Quest to earn XP and rewards.',
  guestTitle: 'Sign in to track quests', guestBody: 'Progress, XP and rewards are saved to your account. You can still open the AI Tutor without signing in.', signIn: 'Sign in or create an account',
  completedOf: (d, t) => `${d} of ${t} completed`, totalXp: 'Total XP', level: 'Level', streak: 'Day streak', days: 'days', questsDone: 'Quests completed', toLevel: l => `To level ${l}`,
  filterLabel: 'Show quests', filters: { all: 'All', open: 'Open', completed: 'Completed' },
  status: { completed: 'Completed', claimable: 'Reward ready', active: 'In progress', available: 'Available', signin: 'Sign-in required' },
  actions: { first_contact: 'Ask the AI Tutor', material_scout: 'Open MaterialSwap', module_explorer: 'Explore modes', xp_hunter: 'Earn XP', claim: xp => `Claim reward (+${xp} XP)`, signIn: 'Sign in to claim', openTutor: 'Open AI Tutor' },
  claiming: 'Claiming reward…', claimError: 'Could not claim the reward. Please try again.', claimed: 'Reward claimed',
  hints: {
    first_contact: 'Ask the AI Tutor your first question — the quest completes automatically.',
    material_scout: 'Make a material selection request in MaterialSwap mode.',
    module_explorer: n => `Ask at least one question in each of the 5 AI Tutor modes. Modes used: ${n} of 5.`,
    xp_hunter: n => `Reach 100 XP by asking the AI Tutor questions. Now: ${n} XP.`,
    streak_master: n => `Visit the platform 3 days in a row. Current streak: ${n} days.`,
    other: 'The reward can be claimed now.',
  },
  units: { xp: 'XP', days: 'days', modules: 'modes' }, progressLabel: 'Quest progress', reward: 'Reward',
  catalogue: 'Main quests', catalogueHint: 'One-time tasks. AI Tutor quests complete automatically.',
  daily: 'Daily', weekly: 'Weekly', recurring: 'Daily and weekly', recurringHint: 'Refresh automatically. Progress is counted by the server.',
  chains: 'Learning chains', chainSteps: (d, t) => `${d} of ${t} steps`, chainStatus: { complete: 'done', current: 'next step', upcoming: 'ahead' },
  achievements: 'Achievements', achievementsHint: (e, t) => `${e} of ${t} earned`, earned: 'Earned', locked: 'Not earned yet', skills: 'Skills',
  loading: 'Loading quests…', catalogueError: 'Could not load quests', catalogueErrorBody: 'Account data is unavailable. Refresh a little later — your progress is not lost.',
  emptyCatalogue: 'No quests yet', emptyCatalogueBody: 'New quests will appear here.', emptyOpen: 'All quests completed', emptyCompleted: 'No completed quests yet',
  gamificationError: 'Could not load daily quests and achievements.', gamificationEmpty: 'Appears after your first learning activity.', signInForProgress: 'Sign in to see daily quests, chains and achievements.',
  completedOn: 'Completed', inProgress: 'In progress',
};

export const QUESTS_COPY: Record<Language, Copy> = { ru, kk, en };
export type QuestsCopy = Copy;
