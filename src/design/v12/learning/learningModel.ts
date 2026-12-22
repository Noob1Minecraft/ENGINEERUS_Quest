/*
 * View-model for the V12 Learning & books page. Content comes unchanged from
 * src/data.ts (TRANSLATIONS roadmap steps and the reviewed BOOKS list). The
 * roadmap is a static guide: there is no stored completion, so none is shown.
 */
import { BOOKS, TRANSLATIONS } from '../../../data';
import type { Book, Language } from '../../../types';

export const LANG_FILTERS = ['all', 'ru', 'en', 'kz'] as const;
export const CATEGORY_FILTERS = ['all', 'mechanical', 'electrical', 'robotics'] as const;
export type LangFilter = (typeof LANG_FILTERS)[number];
export type CategoryFilter = (typeof CATEGORY_FILTERS)[number];

export type Stage = { number: number; title: string; description: string; topics: string[] };

/** The five existing roadmap steps. "1. Основы" → number 1, title "Основы"; topics split from the description. */
export function roadmapStages(lang: Language): Stage[] {
  const t = TRANSLATIONS[lang];
  const raw: Array<[string, string]> = [
    [t.step1Title, t.step1Desc], [t.step2Title, t.step2Desc], [t.step3Title, t.step3Desc], [t.step4Title, t.step4Desc], [t.step5Title, t.step5Desc],
  ];
  return raw.map(([title, description], index) => ({
    number: index + 1,
    title: title.replace(/^\s*\d+\.\s*/, ''),
    description,
    topics: description.split(/,\s*/).map(topic => topic.trim()).filter(Boolean),
  }));
}

export function filterBooks(books: Book[], lang: LangFilter, category: CategoryFilter): Book[] {
  return books.filter(book => (lang === 'all' || book.lang === lang) && (category === 'all' || book.category === category));
}

export function categoryCounts(books: Book[], lang: LangFilter): Record<CategoryFilter, number> {
  const scoped = filterBooks(books, lang, 'all');
  return {
    all: scoped.length,
    mechanical: scoped.filter(book => book.category === 'mechanical').length,
    electrical: scoped.filter(book => book.category === 'electrical').length,
    robotics: scoped.filter(book => book.category === 'robotics').length,
  };
}

export const ALL_BOOKS: Book[] = BOOKS;
