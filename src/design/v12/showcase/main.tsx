import React, { useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '../tokens.css';
import '../base.css';
import '../components.css';
import '../learning.css';
import './showcase.css';
import { Showcase } from './Showcase';
import { SHOWCASE_COPY, type ShowcaseLanguage } from './showcaseCopy';
import { parseTheme, type V12Theme } from '../ui';

// DEV-only, localhost-only entry. It imports no App, auth, API, analytics or storage.
const local = ['localhost', '127.0.0.1', '[::1]'].includes(window.location.hostname);
if (!import.meta.env.DEV || !local) throw new Error('V12 design-system showcase is development-only on localhost');

const parseLang = (value: string | null): ShowcaseLanguage => (value === 'kk' || value === 'en' ? value : 'ru');

/** Theme and language live in the URL only, so screenshots are reproducible and nothing is persisted. */
function ShowcaseApp() {
  const params = new URLSearchParams(window.location.search);
  const [theme, setTheme] = useState<V12Theme>(() => parseTheme(params.get('theme')));
  const [lang, setLang] = useState<ShowcaseLanguage>(() => parseLang(params.get('lang')));

  const sync = useCallback((next: { theme?: V12Theme; lang?: ShowcaseLanguage }) => {
    const url = new URL(window.location.href);
    if (next.theme) url.searchParams.set('theme', next.theme);
    if (next.lang) url.searchParams.set('lang', next.lang);
    window.history.replaceState(null, '', url);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = SHOWCASE_COPY[lang].docTitle;
  }, [lang]);

  return (
    <Showcase
      theme={theme}
      lang={lang}
      onThemeChange={next => { setTheme(next); sync({ theme: next }); }}
      onLangChange={next => { setLang(next); sync({ lang: next }); }}
    />
  );
}

// Reuse the root when Vite hot-reloads this entry module.
const container = document.getElementById('root')! as HTMLElement & { __v12Root?: ReturnType<typeof createRoot> };
container.__v12Root ??= createRoot(container);
container.__v12Root.render(<React.StrictMode><ShowcaseApp /></React.StrictMode>);
