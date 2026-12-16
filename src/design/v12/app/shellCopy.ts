import type { Language } from '../../../types';

export const SHELL_COPY_V12: Record<Language, {
  primaryNav: string; mobileNav: string; allAreas: string; close: string; skip: string;
  light: string; dark: string; language: string; profile: string; signIn: string; feedback: string; loading: string;
  search: string; searchPlaceholder: string; searchLabel: string; noResults: string; destinations: string; tutorModes: string; actions: string;
  themeAction: string; languageAction: string; account: string; demo: string; demoDetail: string; product: string; home: string; location: string;
}> = {
  ru: {
    primaryNav: 'Основная навигация', mobileNav: 'Мобильная навигация', allAreas: 'Все разделы', close: 'Закрыть', skip: 'Перейти к содержимому',
    light: 'Включить светлую тему', dark: 'Включить тёмную тему', language: 'Язык интерфейса', profile: 'Открыть профиль', signIn: 'Войти', feedback: 'Отправить бета-отзыв', loading: 'Загрузка аккаунта',
    search: 'Поиск или переход…', searchPlaceholder: 'Раздел, режим или действие', searchLabel: 'Быстрый переход', noResults: 'Ничего не найдено', destinations: 'Разделы', tutorModes: 'Режимы ИИ-Тьютора', actions: 'Действия',
    themeAction: 'Сменить тему', languageAction: 'Язык', account: 'Аккаунт', demo: 'Демо', demoDetail: 'Демонстрационные данные, не реальный аккаунт', product: 'Engineerus Quest', home: 'На главную', location: 'Текущий раздел',
  },
  kk: {
    primaryNav: 'Негізгі навигация', mobileNav: 'Мобильді навигация', allAreas: 'Барлық бөлімдер', close: 'Жабу', skip: 'Мазмұнға өту',
    light: 'Ашық тақырыпты қосу', dark: 'Қараңғы тақырыпты қосу', language: 'Интерфейс тілі', profile: 'Профильді ашу', signIn: 'Кіру', feedback: 'Бета-пікір жіберу', loading: 'Аккаунт жүктелуде',
    search: 'Іздеу немесе өту…', searchPlaceholder: 'Бөлім, режим немесе әрекет', searchLabel: 'Жылдам өту', noResults: 'Ештеңе табылмады', destinations: 'Бөлімдер', tutorModes: 'ЖИ-Тьютор режимдері', actions: 'Әрекеттер',
    themeAction: 'Тақырыпты ауыстыру', languageAction: 'Тіл', account: 'Аккаунт', demo: 'Демо', demoDetail: 'Демонстрациялық деректер, нақты аккаунт емес', product: 'Engineerus Quest', home: 'Басты бетке', location: 'Ағымдағы бөлім',
  },
  en: {
    primaryNav: 'Primary navigation', mobileNav: 'Mobile navigation', allAreas: 'All areas', close: 'Close', skip: 'Skip to content',
    light: 'Switch to light theme', dark: 'Switch to dark theme', language: 'Interface language', profile: 'Open profile', signIn: 'Sign in', feedback: 'Send beta feedback', loading: 'Loading account',
    search: 'Search or jump to…', searchPlaceholder: 'Area, mode or action', searchLabel: 'Quick jump', noResults: 'No matches', destinations: 'Areas', tutorModes: 'AI Tutor modes', actions: 'Actions',
    themeAction: 'Change theme', languageAction: 'Language', account: 'Account', demo: 'Demo', demoDetail: 'Demo data, not a real account', product: 'Engineerus Quest', home: 'Go to Dashboard', location: 'Current location',
  },
};

export const LANGUAGE_NAMES: Record<Language, string> = { ru: 'Русский', kk: 'Қазақша', en: 'English' };
