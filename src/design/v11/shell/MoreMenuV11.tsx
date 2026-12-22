import React, { useEffect, useRef, type RefObject } from 'react';
import { X } from 'lucide-react';
import type { ChromeBottomNavProps } from '../../../components/applicationChrome';
import { authorizedGroups, SHELL_COPY, selectDestination } from './shellNavigation';
import { useThemeV11 } from './ThemeProviderV11';
type Props = ChromeBottomNavProps & { open: boolean; onClose: () => void; returnFocus: RefObject<HTMLButtonElement | null> };
export function MoreMenuV11({ open, onClose, returnFocus, activeTab, lang, onSelectTab, authenticated, showAdmin }: Props) {
  const { theme } = useThemeV11(); const dialog = useRef<HTMLDialogElement>(null); const closeButton = useRef<HTMLButtonElement>(null);
  const closeRef = useRef(onClose); closeRef.current = onClose;
  const restoreFocus = useRef(true); const unlock = useRef<() => void>(() => {});
  const dismiss = (restore = true) => { restoreFocus.current = restore; unlock.current(); dialog.current?.close(); closeRef.current(); };
  useEffect(() => {
    if (!open) return;
    const node = dialog.current; if (!node) return;
    restoreFocus.current = true;
    node.showModal(); closeButton.current?.focus();
    // Own only this temporary overflow value; release before selecting an auth-gated page.
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    let released = false;
    unlock.current = () => { if (!released && document.body.style.overflow === 'hidden') document.body.style.overflow = previous; released = true; };
    const desktop = window.matchMedia('(min-width: 1024px)');
    const resize = () => { if (desktop.matches) { restoreFocus.current = false; node.close(); closeRef.current(); } };
    desktop.addEventListener('change', resize);
    return () => { desktop.removeEventListener('change', resize); unlock.current(); node.close(); if (restoreFocus.current) returnFocus.current?.focus({ preventScroll: true }); };
  }, [open, returnFocus]);
  return <dialog id="v11-more-dialog" ref={dialog} data-eq-v11 data-theme={theme} className="v11-more" aria-labelledby="v11-more-title" onKeyDown={event => {
    if (event.key !== 'Tab') return;
    const buttons = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));
    const first = buttons[0]; const last = buttons[buttons.length - 1];
    if ((!event.shiftKey && document.activeElement === last) || (event.shiftKey && document.activeElement === first)) {
      event.preventDefault(); (event.shiftKey ? last : first)?.focus();
    }
  }} onCancel={event => { event.preventDefault(); dismiss(); }} onClick={event => { if (event.target === event.currentTarget) dismiss(); }}>
    <div className="v11-more-content"><div className="v11-more-heading"><h2 id="v11-more-title">{SHELL_COPY[lang].all}</h2><button type="button" ref={closeButton} onClick={() => dismiss()} aria-label={SHELL_COPY[lang].close}><X aria-hidden="true"/></button></div>
      {authorizedGroups(authenticated, showAdmin).map(group => <section className="v11-group" key={group.id}><h3 id={'v11-more-' + group.id}>{group.labels[lang]}</h3><nav aria-labelledby={'v11-more-' + group.id}>{group.items.map(item => { const Icon = item.icon; return <button type="button" key={item.id} aria-current={activeTab === item.id ? 'page' : undefined} onClick={() => { dismiss(false); selectDestination(item.id, onSelectTab); }}><Icon aria-hidden="true"/><span>{item.labels[lang]}</span></button>; })}</nav></section>)}
    </div>
  </dialog>;
}
