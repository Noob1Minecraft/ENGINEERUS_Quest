import { APP_NAVIGATION_GROUPS } from '../../../components/appNavigation';
import type { Language } from '../../../types';
export const PRIMARY_IDS = ['home', 'quests', 'ai'] as const;
export const MOBILE_LABELS: Record<Language, Record<typeof PRIMARY_IDS[number] | 'more', string>> = {
  ru: { home: 'Главная', quests: 'Квесты', ai: 'Тьютор', more: 'Ещё' },
  kk: { home: 'Басты бет', quests: 'Квесттер', ai: 'Тьютор', more: 'Тағы' },
  en: { home: 'Home', quests: 'Quests', ai: 'Tutor', more: 'More' },
};
export const SHELL_COPY = {
  ru: { navigation: 'Основная навигация', mobile: 'Мобильная навигация', all: 'Все разделы', close: 'Закрыть меню', skip: 'Перейти к содержимому', light: 'Включить светлую тему', dark: 'Включить тёмную тему', language: 'Язык интерфейса', profile: 'Открыть профиль', signIn: 'Войти', feedback: 'Отправить бета-отзыв', loading: 'Загрузка аккаунта' },
  kk: { navigation: 'Негізгі навигация', mobile: 'Мобильді навигация', all: 'Барлық бөлімдер', close: 'Мәзірді жабу', skip: 'Мазмұнға өту', light: 'Ашық тақырыпты қосу', dark: 'Қараңғы тақырыпты қосу', language: 'Интерфейс тілі', profile: 'Профильді ашу', signIn: 'Кіру', feedback: 'Бета-пікір жіберу', loading: 'Аккаунт жүктелуде' },
  en: { navigation: 'Primary navigation', mobile: 'Mobile navigation', all: 'All areas', close: 'Close menu', skip: 'Skip to content', light: 'Switch to light theme', dark: 'Switch to dark theme', language: 'Interface language', profile: 'Open profile', signIn: 'Sign in', feedback: 'Send beta feedback', loading: 'Loading account' },
};
export function authorizedGroups(authenticated = false, showAdmin = false) {
  return APP_NAVIGATION_GROUPS.map(group => ({ ...group, items: group.items.filter(item => item.id !== 'admin' || (authenticated && showAdmin)) })).filter(group => group.items.length);
}
export function isMoreDestination(id: string): boolean { return !PRIMARY_IDS.some(primary => primary === id) && APP_NAVIGATION_GROUPS.some(group => group.items.some(item => item.id === id)); }
export function selectDestination(id: string, onSelectTab: (id: string) => void) {
  onSelectTab(id);
  // Do not scroll the Tutor transcript or steal focus from an auth dialog.
  window.requestAnimationFrame(() => { if (!document.querySelector('[aria-modal="true"], dialog[open]')) document.getElementById('v11-main')?.focus({ preventScroll: true }); });
}
