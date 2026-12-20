import type { Language } from '../../../types';
import { DASHBOARD_COPY } from '../../v11/dashboard/dashboardCopy';

/** Strings new in V12. Everything else reuses the reviewed V11 Dashboard copy. */
const V12_EXTRA: Record<Language, {
  greetingGuest: string; continueLabel: string; progressTitle: string; toNextLevel: (level: number) => string; days: string;
  activeQuests: string; inProgress: string; available: string; questProgress: string; rewardLabel: string; tutorModes: string;
  openMode: string; chainStep: (done: number, total: number) => string; chainStatus: { complete: string; current: string; upcoming: string };
  detailsTitle: string; retryLabel: string; emptyRecent: string;
}> = {
  ru: {
    greetingGuest: 'Добро пожаловать в Engineerus Quest', continueLabel: 'Продолжить', progressTitle: 'Прогресс', toNextLevel: level => `До уровня ${level}`, days: 'дн.',
    activeQuests: 'Активные квесты', inProgress: 'В процессе', available: 'Доступен', questProgress: 'Прогресс квеста', rewardLabel: 'Награда', tutorModes: 'Режимы ИИ-Тьютора',
    openMode: 'Открыть режим', chainStep: (done, total) => `${done} из ${total} шагов`, chainStatus: { complete: 'выполнен', current: 'следующий шаг', upcoming: 'впереди' },
    detailsTitle: 'XP, достижения и навыки', retryLabel: 'Повторить загрузку', emptyRecent: 'Другие сохранённые беседы появятся здесь.',
  },
  kk: {
    greetingGuest: 'Engineerus Quest-ке қош келдіңіз', continueLabel: 'Жалғастыру', progressTitle: 'Прогресс', toNextLevel: level => `${level}-деңгейге дейін`, days: 'күн',
    activeQuests: 'Белсенді квесттер', inProgress: 'Орындалуда', available: 'Қолжетімді', questProgress: 'Квест прогресі', rewardLabel: 'Марапат', tutorModes: 'ЖИ-Тьютор режимдері',
    openMode: 'Режимді ашу', chainStep: (done, total) => `${total} қадамның ${done}-і`, chainStatus: { complete: 'орындалды', current: 'келесі қадам', upcoming: 'алда' },
    detailsTitle: 'XP, жетістіктер және дағдылар', retryLabel: 'Қайта жүктеу', emptyRecent: 'Басқа сақталған әңгімелер осында шығады.',
  },
  en: {
    greetingGuest: 'Welcome to Engineerus Quest', continueLabel: 'Continue', progressTitle: 'Progress', toNextLevel: level => `To level ${level}`, days: 'days',
    activeQuests: 'Active quests', inProgress: 'In progress', available: 'Available', questProgress: 'Quest progress', rewardLabel: 'Reward', tutorModes: 'AI Tutor modes',
    openMode: 'Open mode', chainStep: (done, total) => `${done} of ${total} steps`, chainStatus: { complete: 'done', current: 'next step', upcoming: 'ahead' },
    detailsTitle: 'XP, achievements and skills', retryLabel: 'Retry', emptyRecent: 'Other saved conversations will appear here.',
  },
};

export const DASHBOARD_V12_COPY = {
  ru: { ...DASHBOARD_COPY.ru, ...V12_EXTRA.ru },
  kk: { ...DASHBOARD_COPY.kk, ...V12_EXTRA.kk },
  en: { ...DASHBOARD_COPY.en, ...V12_EXTRA.en },
};
export type DashboardV12Copy = (typeof DASHBOARD_V12_COPY)['en'];
