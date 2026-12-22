import React from 'react';
import { cx } from './utils';

export type V12Theme = 'light' | 'dark';

export const parseTheme = (value: string | null | undefined): V12Theme => (value === 'dark' ? 'dark' : 'light');

/**
 * Opt-in scope for V12 tokens and foundations. Everything inside inherits the
 * theme; nested roots may force a different theme (e.g. side-by-side previews).
 */
export function ThemeRoot({ theme, children, className, as: Element = 'div', lang }: {
  theme: V12Theme;
  children: React.ReactNode;
  className?: string;
  as?: 'div' | 'section';
  lang?: string;
}) {
  return (
    <Element data-eq-v12="" data-theme={theme} lang={lang} className={cx('v12-root', className)}>
      {children}
    </Element>
  );
}
