import React, { useRef, useState } from 'react';
import { Menu } from 'lucide-react';
import type { ChromeBottomNavProps } from '../../../components/applicationChrome';
import { getNavigationItem } from '../../../components/appNavigation';
import { useThemeV11 } from './ThemeProviderV11';
import { MoreMenuV11 } from './MoreMenuV11';
import { PRIMARY_IDS, MOBILE_LABELS, SHELL_COPY, isMoreDestination, selectDestination } from './shellNavigation';
export function BottomNavV11(props: ChromeBottomNavProps) {
  const { activeTab, lang, onSelectTab } = props; const { theme } = useThemeV11();
  const [open, setOpen] = useState(false); const more = useRef<HTMLButtonElement>(null);
  return <><nav data-eq-v11 data-theme={theme} className="v11-bottom" aria-label={SHELL_COPY[lang].mobile}>
    {PRIMARY_IDS.map(id => { const Icon = getNavigationItem(id)!.icon; return <button type="button" key={id} aria-current={activeTab === id ? 'page' : undefined} onClick={() => selectDestination(id, onSelectTab)}><Icon aria-hidden="true"/><span>{MOBILE_LABELS[lang][id]}</span></button>; })}
    <button type="button" ref={more} aria-haspopup="dialog" aria-expanded={open} aria-controls="v11-more-dialog" data-active={isMoreDestination(activeTab) || undefined} onClick={() => setOpen(true)}><Menu aria-hidden="true"/><span>{MOBILE_LABELS[lang].more}</span></button>
  </nav><MoreMenuV11 {...props} open={open} onClose={() => setOpen(false)} returnFocus={more}/></>;
}
