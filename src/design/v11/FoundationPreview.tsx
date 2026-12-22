import React, { useEffect, useState } from 'react';
import type { Language } from '../../types';
import { BrandLogo } from '../../components/BrandLogo';
import { FOUNDATION_COPY, FOUNDATION_PALETTES, type FoundationTheme } from './previewCopy';

export function FoundationPreview({ initialLanguage = 'ru', initialTheme = 'light' }: {
  initialLanguage?: Language; initialTheme?: FoundationTheme;
}) {
  const [language, setLanguage] = useState(initialLanguage);
  const [theme, setTheme] = useState(initialTheme);
  const [showError, setShowError] = useState(false);
  const [actionShown, setActionShown] = useState(false);
  const c = FOUNDATION_COPY[language];
  useEffect(() => { document.documentElement.lang = language; }, [language]);
  return <div data-eq-v11="foundation" data-theme={theme} lang={language}>
    <div className="eq-v11-frame">
      <header className="eq-v11-header">
        <div className="eq-v11-brand">
          <span className="eq-v11-logo-plate"><BrandLogo eager /></span>
          <div><p className="eq-v11-brand-name">Engineerus Quest</p><p className="eq-v11-caption">{c.label}</p></div>
        </div>
        <div className="eq-v11-controls">
          <div className="eq-v11-language" role="group" aria-label={c.language}>
            {(['ru','kk','en'] as const).map(code => <button key={code} type="button" lang={code} aria-label={{ru:'Русский',kk:'Қазақша',en:'English'}[code]} aria-pressed={language === code} onClick={() => setLanguage(code)}>{code.toUpperCase()}</button>)}
          </div>
          <button type="button" id="p0-theme" className="eq-v11-button" onClick={() => setTheme(previous => previous === 'light' ? 'dark' : 'light')}>{theme === 'light' ? c.dark : c.light}</button>
        </div>
      </header>
      <main>
        <div className="eq-v11-heading"><h1>{c.title}</h1><p className="eq-v11-muted">{c.note}</p></div>
        <div className="eq-v11-grid">
          <section className="eq-v11-panel" aria-labelledby="p0-colors"><h2 id="p0-colors">{c.colors}</h2>
            <div className="eq-v11-swatches">{Object.entries(FOUNDATION_PALETTES[theme]).map(([name,value]) => <div key={name}><div className={'eq-v11-swatch eq-v11-swatch--'+name} aria-hidden="true"/><p>{name}</p><p className="eq-v11-caption">{value}</p></div>)}</div>
          </section>
          <section className="eq-v11-panel" aria-labelledby="p0-type"><h2 id="p0-type">{c.type}</h2>
            <div className="eq-v11-stack"><p>{c.sample}</p><p className="eq-v11-technical">F = 12 kN · L = 4 m · a = 1.5 m</p><p className="eq-v11-caption">{c.caption}</p><p lang="kk">Әә Ғғ Ққ Ңң Өө Ұұ Үү Һһ Іі</p><p lang="ru">Инженерная задача · Ёё Йй</p><p lang="en">Engineering workspace · Aa Zz</p></div>
          </section>
          <section className="eq-v11-panel" aria-labelledby="p0-actions"><h2 id="p0-actions">{c.buttons}</h2>
            <div className="eq-v11-stack"><div className="eq-v11-row"><button type="button" className="eq-v11-button eq-v11-button--primary" onClick={() => setActionShown(true)}>{c.primary}</button><button type="button" className="eq-v11-button" onClick={() => setActionShown(true)}>{c.secondary}</button><button type="button" className="eq-v11-button eq-v11-button--ghost" onClick={() => setActionShown(true)}>{c.ghost}</button></div>
              <div className="eq-v11-row"><button type="button" className="eq-v11-button" disabled>{c.disabled}</button><button type="button" className="eq-v11-button" disabled aria-busy="true">{c.loading}</button></div>
              <p role="status" className="eq-v11-caption">{actionShown ? c.done : ''}</p>
            </div>
          </section>
          <section className="eq-v11-panel" aria-labelledby="p0-fields"><h2 id="p0-fields">{c.fields}</h2>
            <div className="eq-v11-stack"><label className="eq-v11-field" htmlFor="p0-field">{c.field}<input id="p0-field" type="text" placeholder={c.placeholder} aria-invalid={showError || undefined} aria-describedby={showError ? 'p0-field-error' : undefined}/></label>
              {showError && <p id="p0-field-error" className="eq-v11-error" role="status">{c.error}</p>}
              <button type="button" id="p0-error-toggle" className="eq-v11-button" aria-pressed={showError} onClick={() => setShowError(previous => !previous)}>{showError ? c.hideError : c.showError}</button>
              <label className="eq-v11-check"><input type="checkbox" defaultChecked/><span>{c.check}</span></label>
            </div>
          </section>
          <section className="eq-v11-panel" aria-labelledby="p0-feedback"><h2 id="p0-feedback">{c.empty}</h2><p className="eq-v11-muted">{c.emptyBody}</p></section>
          <section className="eq-v11-panel" aria-labelledby="p0-status"><h2 id="p0-status">{c.success}</h2><div className="eq-v11-stack"><div className="eq-v11-status eq-v11-status--success"><p>{c.successBody}</p></div><div className="eq-v11-status eq-v11-status--error"><p>{c.errorState}</p><p className="eq-v11-caption">{c.errorBody}</p></div></div></section>
        </div>
      </main>
      <footer className="eq-v11-footer eq-v11-caption">{c.footer}</footer>
    </div>
  </div>;
}
