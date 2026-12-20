import React, { useEffect, useRef, useState } from 'react';
import { Globe, Moon, Sun, UserRound, MessageSquareText } from 'lucide-react';
import { BrandLogo } from '../../../components/BrandLogo';
import { getNavigationLabel } from '../../../components/appNavigation';
import type { ChromeHeaderProps } from '../../../components/applicationChrome';
import type { Language } from '../../../types';
import { browserReviewMode, REVIEW_LABELS } from './reviewMode';
import { useThemeV11 } from './ThemeProviderV11';
import { SHELL_COPY, selectDestination } from './shellNavigation';
const LANGUAGES: Language[] = ['ru', 'kk', 'en'];
const NAMES = { ru: 'Русский', kk: 'Қазақша', en: 'English' };
export function HeaderV11({ user, lang, onSetLang, activeTab, onSelectTab, onOpenProfile, authenticated, onOpenFeedback, authLoading, accountLoading }: ChromeHeaderProps) {
  const { theme, toggleTheme } = useThemeV11();
  const review=browserReviewMode();
  const copy = SHELL_COPY[lang]; const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null); const menu = useRef<HTMLDivElement>(null); const languageRoot = useRef<HTMLDivElement>(null);
  const close = () => { setOpen(false); trigger.current?.focus(); };
  useEffect(() => {
    if (!open) return;
    menu.current?.querySelector<HTMLButtonElement>('[aria-checked="true"]')?.focus();
    const outside = (event: PointerEvent) => { if (!languageRoot.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener('pointerdown', outside); return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  return <header data-eq-v11 data-theme={theme} className="v11-header" data-preview-mock={review.mock||undefined}>
    <a href="#v11-main" className="v11-skip">{copy.skip}</a>
    <button type="button" className="v11-brand" onClick={() => selectDestination('home', onSelectTab)} aria-label="Engineerus Quest"><span className="v11-logo"><BrandLogo decorative eager/></span><span>Engineerus Quest</span></button>
    {review.mock&&<span className="v11-review-notice" role="note" aria-label={REVIEW_LABELS[lang].full+'. '+REVIEW_LABELS[lang].detail}><span className="v11-review-full">{REVIEW_LABELS[lang].full}</span><span className="v11-review-short">{REVIEW_LABELS[lang].short}</span></span>}
    <span className="v11-page">{getNavigationLabel(activeTab, lang)}</span>
    <div className="v11-header-actions">
      {authenticated && <button type="button" className="v11-feedback" aria-label={copy.feedback} onClick={onOpenFeedback}><MessageSquareText aria-hidden="true"/></button>}
      <div className="v11-language" ref={languageRoot} onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
        <button ref={trigger} type="button" aria-haspopup="menu" aria-expanded={open} aria-controls={open ? 'v11-languages' : undefined} aria-label={NAMES[lang] + '. ' + copy.language} onClick={() => setOpen(value => !value)} onKeyDown={event => { if (event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); setOpen(true); } }}><Globe aria-hidden="true"/><span>{lang.toUpperCase()}</span></button>
        {open && <div id="v11-languages" ref={menu} role="menu" aria-label={copy.language} className="v11-language-menu" onKeyDown={event => {
          if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); }
          const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button'));
          const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
          const target = event.key === 'Home' ? 0 : event.key === 'End' ? buttons.length - 1 : event.key === 'ArrowDown' ? (index + 1) % buttons.length : event.key === 'ArrowUp' ? (index + buttons.length - 1) % buttons.length : -1;
          if (target >= 0) { event.preventDefault(); buttons[target].focus(); }
        }}>{LANGUAGES.map(language => <button type="button" key={language} role="menuitemradio" aria-checked={lang === language} onClick={() => { onSetLang(language); close(); }}>{NAMES[language]}</button>)}</div>}
      </div>
      <button type="button" onClick={toggleTheme} aria-label={theme === 'light' ? copy.dark : copy.light}>{theme === 'light' ? <Moon aria-hidden="true"/> : <Sun aria-hidden="true"/>}</button>
      <button type="button" className="v11-account" onClick={onOpenProfile} disabled={authLoading} aria-label={authLoading || accountLoading ? copy.loading : authenticated ? copy.profile : copy.signIn} aria-busy={authLoading || accountLoading || undefined}><UserRound aria-hidden="true"/><span>{authLoading || accountLoading ? '…' : authenticated ? user.username : copy.signIn}</span></button>
    </div>
  </header>;
}
