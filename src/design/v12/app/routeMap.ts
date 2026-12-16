/*
 * V12 placement of every existing destination (see docs/design/v12-route-map.md).
 * Destinations, labels, icons and the admin permission come from the existing
 * registry; this file only decides where each one is shown.
 */
import { APP_NAVIGATION_GROUPS, type AppNavigationGroup } from '../../../components/appNavigation';
import type { Language } from '../../../types';

/** Mobile tab bar, in order. The fifth slot is always "More". Remove 'roadmap' to return to four tabs. */
export const MOBILE_PRIMARY = ['home', 'roadmap', 'ai', 'quests'] as const;
export type MobilePrimaryId = (typeof MOBILE_PRIMARY)[number];

/** Short labels for the mobile tab bar only; desktop and menus use the registry names. */
export const MOBILE_LABELS: Record<Language, Record<MobilePrimaryId | 'more', string>> = {
  ru: { home: 'Главная', roadmap: 'Обучение', ai: 'Тьютор', quests: 'Квесты', more: 'Ещё' },
  kk: { home: 'Басты бет', roadmap: 'Оқу', ai: 'Тьютор', quests: 'Квесттер', more: 'Тағы' },
  en: { home: 'Home', roadmap: 'Learn', ai: 'Tutor', quests: 'Quests', more: 'More' },
};

/** AI Tutor modes reachable through the existing onNavigate('ai', module) handler. */
export const TUTOR_MODES = [
  { id: 'tutor', name: { ru: 'ИИ-Тьютор', kk: 'ЖИ-Тьютор', en: 'AI Tutor' } },
  { id: 'material', name: { ru: 'MaterialSwap', kk: 'MaterialSwap', en: 'MaterialSwap' } },
  { id: 'patent', name: { ru: 'PatentCraft', kk: 'PatentCraft', en: 'PatentCraft' } },
  { id: 'engi_legal', name: { ru: 'EngiLegal', kk: 'EngiLegal', en: 'EngiLegal' } },
  { id: 'engi_match', name: { ru: 'EngiMatch (режим Тьютора)', kk: 'EngiMatch (Тьютор режимі)', en: 'EngiMatch (Tutor mode)' } },
] as const;

/** Registry groups the current user may see. Admin needs sign-in AND the existing showAdmin permission. */
export function visibleGroups(authenticated = false, showAdmin = false): AppNavigationGroup[] {
  return APP_NAVIGATION_GROUPS
    .map(group => ({ ...group, items: group.items.filter(item => item.id !== 'admin' || (authenticated && showAdmin)) }))
    .filter(group => group.items.length > 0);
}

export const ALL_DESTINATION_IDS = APP_NAVIGATION_GROUPS.flatMap(group => group.items.map(item => item.id));

export function isMobilePrimary(id: string): id is MobilePrimaryId {
  return (MOBILE_PRIMARY as readonly string[]).includes(id);
}

/** Where a destination appears. Every destination is in the sidebar, More and the command menu. */
export function placement(id: string) {
  return { sidebar: true, mobileTab: isMobilePrimary(id), moreMenu: true, commandMenu: true, adminOnly: id === 'admin' };
}

export function groupOf(id: string): AppNavigationGroup | undefined {
  return APP_NAVIGATION_GROUPS.find(group => group.items.some(item => item.id === id));
}

/** Navigate, then move focus to main without scrolling (unless a dialog is open). */
export function goTo(id: string, onSelectTab: (id: string) => void) {
  onSelectTab(id);
  window.requestAnimationFrame(() => {
    if (!document.querySelector('[aria-modal="true"], dialog[open]')) document.getElementById('v11-main')?.focus({ preventScroll: true });
  });
}
