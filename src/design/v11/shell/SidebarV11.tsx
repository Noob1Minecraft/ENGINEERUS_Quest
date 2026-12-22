import React from 'react';
import type { ChromeSidebarProps } from '../../../components/applicationChrome';
import { authorizedGroups, selectDestination, SHELL_COPY } from './shellNavigation';
import { useThemeV11 } from './ThemeProviderV11';
export function SidebarV11({ activeTab, language, onSelectTab, showAdmin, authenticated }: ChromeSidebarProps) {
  const { theme } = useThemeV11();
  return <aside data-eq-v11 data-theme={theme} className="v11-sidebar" aria-label={SHELL_COPY[language].navigation}>
    {authorizedGroups(authenticated, showAdmin).map(group => <section className="v11-group" key={group.id}>
      <h2 id={'v11-side-' + group.id}>{group.labels[language]}</h2>
      <nav aria-labelledby={'v11-side-' + group.id}>{group.items.map(item => { const Icon = item.icon;
        return <button type="button" key={item.id} aria-current={item.id === activeTab ? 'page' : undefined} onClick={() => selectDestination(item.id, onSelectTab)}><Icon aria-hidden="true"/><span>{item.labels[language]}</span></button>;
      })}</nav>
    </section>)}
  </aside>;
}
