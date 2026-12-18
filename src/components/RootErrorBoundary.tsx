import React, { Component, type ReactNode } from 'react';
import type { Language } from '../types';
import type { ErrorFallbackProps } from './authController';

const MESSAGES = {
  ru: { title: 'Не удалось отобразить страницу.', help: 'Попробуйте обновить страницу. Если ошибка повторится, вернитесь позже.', reload: 'Обновить страницу' },
  kk: { title: 'Қолданбаны көрсету мүмкін болмады.', help: 'Бетті қайта жүктеп көріңіз. Қате қайталанса, кейінірек оралыңыз.', reload: 'Бетті қайта жүктеу' },
  en: { title: 'Engineerus Quest could not display this page.', help: 'Try reloading the page. If the problem continues, please return later.', reload: 'Reload page' },
};

function fallbackLanguage(): Language {
  // Stay independent of auth, translation hooks, and the failed component tree.
  try {
    const stored = window.localStorage.getItem('lang');
    if (stored === 'ru' || stored === 'kk' || stored === 'en') return stored;
  } catch { /* Storage may be unavailable; the document language is still usable. */ }
  const language = typeof document === 'undefined' ? '' : document.documentElement.lang;
  return language === 'en' || language === 'kk' ? language : 'ru';
}

type BoundaryProps = {
  children: ReactNode;
  /** DEV-only V12 fallback (preview). Receives the same localized copy; never the error itself. */
  renderFallback?: (props: ErrorFallbackProps) => ReactNode;
};

export class RootErrorBoundary extends Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    // Do not retain or display the error, component stack, or application data.
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;
    const language = fallbackLanguage();
    const message = MESSAGES[language];
    if (this.props.renderFallback) return this.props.renderFallback({ language, ...message, onReload: () => window.location.reload() });
    return (
      <main role="alert" lang={language} style={{ maxWidth: '42rem', margin: '3rem auto', padding: '1.5rem' }}>
        <h1>{message.title}</h1>
        <p>{message.help}</p>
        <button type="button" onClick={() => window.location.reload()}>{message.reload}</button>
      </main>
    );
  }
}
