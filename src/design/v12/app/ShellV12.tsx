import React, { useEffect, useState } from 'react';
import { Languages, Menu, MessageSquareText, Moon, Search, Sun, UserRound } from 'lucide-react';
import { getNavigationItem } from '../../../components/appNavigation';
import type { ChromeBottomNavProps, ChromeHeaderProps, ChromeSidebarProps } from '../../../components/applicationChrome';
import { browserReviewMode } from '../../v11/shell/reviewMode';
import { Avatar, Badge, BrandMark, Button, Dialog, DropdownMenu, IconButton, Kbd, NavItem, NavSection, Tooltip } from '../ui';
import { CommandMenu } from './CommandMenu';
import { goTo, groupOf, isMobilePrimary, MOBILE_LABELS, MOBILE_PRIMARY, visibleGroups } from './routeMap';
import { LANGUAGE_NAMES, SHELL_COPY_V12 } from './shellCopy';
import { useShell } from './ShellContext';

/* ------------------------------------------------------------------ header */

export function HeaderV12({ user, lang, onSetLang, activeTab, onSelectTab, onOpenProfile, authenticated, onOpenFeedback, authLoading, accountLoading }: ChromeHeaderProps) {
  const { theme, toggleTheme, setCommandOpen } = useShell();
  const copy = SHELL_COPY_V12[lang];
  const review = browserReviewMode();
  const group = groupOf(activeTab);
  const page = getNavigationItem(activeTab)?.labels[lang] ?? activeTab;
  const busy = Boolean(authLoading || accountLoading);
  const accountName = busy ? copy.loading : authenticated ? user.username : copy.signIn;

  return (
    <header className="v12-root v12-header">
      <a href="#v11-main" className="v12-header__skip">{copy.skip}</a>
      <div className="v12-header__brand">
        <button type="button" className="v12-header__home" onClick={() => goTo('home', onSelectTab)} aria-label={`${copy.product}. ${copy.home}`}>
          <BrandMark />
        </button>
      </div>
      <nav className="v12-header__crumbs" aria-label={copy.location}>
        {group && <span className="v12-header__group">{group.labels[lang]}</span>}
        {group && <span className="v12-header__slash" aria-hidden="true">/</span>}
        <span className="v12-header__page" aria-current="page">{page}</span>
      </nav>
      {review.mock && (
        <Tooltip content={copy.demoDetail} side="bottom">
          <span className="v12-header__demo" tabIndex={0} role="note" aria-label={copy.demoDetail}><Badge tone="warning" variant="outline">{copy.demo}</Badge></span>
        </Tooltip>
      )}
      <div className="v12-header__actions">
        <button type="button" className="v12-header__search" onClick={() => setCommandOpen(true)} aria-label={copy.searchLabel} aria-keyshortcuts="Control+K Meta+K">
          <Search aria-hidden="true" />
          <span className="v12-header__search-text">{copy.search}</span>
          <Kbd>Ctrl K</Kbd>
        </button>
        {authenticated && (
          <Tooltip content={copy.feedback} side="bottom">
            <IconButton className="v12-header__optional" label={copy.feedback} icon={<MessageSquareText />} onClick={onOpenFeedback} />
          </Tooltip>
        )}
        <DropdownMenu
          align="end"
          label={copy.language}
          trigger={props => (
            <button {...props} type="button" className="v12-header__lang" aria-label={`${LANGUAGE_NAMES[lang]}. ${copy.language}`}>
              <Languages aria-hidden="true" />
              <span>{lang.toUpperCase()}</span>
            </button>
          )}
          items={(['ru', 'kk', 'en'] as const).map(code => ({ type: 'radio' as const, id: code, label: LANGUAGE_NAMES[code], checked: code === lang, onSelect: () => onSetLang(code) }))}
        />
        <Tooltip content={theme === 'dark' ? copy.light : copy.dark} side="bottom" align="end">
          <IconButton label={theme === 'dark' ? copy.light : copy.dark} icon={theme === 'dark' ? <Sun /> : <Moon />} onClick={toggleTheme} />
        </Tooltip>
        <button type="button" className="v12-header__account" onClick={onOpenProfile} disabled={authLoading} aria-busy={busy || undefined} aria-label={busy ? copy.loading : authenticated ? `${copy.profile}: ${user.username}` : copy.signIn}>
          {authenticated && !busy ? <Avatar name={user.username || 'EQ'} size="sm" /> : <UserRound aria-hidden="true" />}
          <span className="v12-header__account-name">{accountName}</span>
        </button>
      </div>
      <CommandMenu lang={lang} authenticated={authenticated} onSelectTab={onSelectTab} onSetLang={onSetLang} />
    </header>
  );
}

/* ----------------------------------------------------------------- sidebar */

export function SidebarV12({ activeTab, language, onSelectTab, showAdmin, authenticated }: ChromeSidebarProps) {
  const { setCommandOpen, setShowAdmin } = useShell();
  const copy = SHELL_COPY_V12[language];
  useEffect(() => { setShowAdmin(Boolean(showAdmin)); }, [showAdmin, setShowAdmin]);
  return (
    <div className="v12-root v12-sidebar">
      <button type="button" className="v12-sidebar__search" onClick={() => setCommandOpen(true)} aria-keyshortcuts="Control+K Meta+K" title="Ctrl K">
        <Search aria-hidden="true" />
        <span>{copy.search}</span>
      </button>
      <nav aria-label={copy.primaryNav}>
        {visibleGroups(authenticated, showAdmin).map(group => (
          <NavSection key={group.id} title={group.labels[language]}>
            {group.items.map(item => {
              const Icon = item.icon;
              return <NavItem key={item.id} label={item.labels[language]} icon={<Icon />} active={item.id === activeTab} onClick={() => goTo(item.id, onSelectTab)} />;
            })}
          </NavSection>
        ))}
      </nav>
    </div>
  );
}

/* ------------------------------------------------------- mobile bar + More */

export function BottomNavV12({ activeTab, onSelectTab, lang, showAdmin, authenticated }: ChromeBottomNavProps) {
  const { setCommandOpen } = useShell();
  const copy = SHELL_COPY_V12[lang];
  const [open, setOpen] = useState(false);
  const moreActive = !isMobilePrimary(activeTab);

  // Leaving the mobile layout closes the sheet so it cannot linger on desktop.
  useEffect(() => {
    if (!open || typeof window.matchMedia !== 'function') return;
    const media = window.matchMedia('(min-width: 1024px)');
    const onChange = () => { if (media.matches) setOpen(false); };
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, [open]);

  const pick = (id: string) => { setOpen(false); goTo(id, onSelectTab); };

  return (
    <>
      <nav className="v12-root v12-bottom" aria-label={copy.mobileNav}>
        <ul role="list" className="v12-bottom__list">
          {MOBILE_PRIMARY.map(id => {
            const Icon = getNavigationItem(id)!.icon;
            return (
              <li key={id}>
                <button type="button" className="v12-bottom__item" aria-current={activeTab === id ? 'page' : undefined} onClick={() => goTo(id, onSelectTab)}>
                  <span className="v12-bottom__icon" aria-hidden="true"><Icon /></span>
                  <span className="v12-bottom__label">{MOBILE_LABELS[lang][id]}</span>
                </button>
              </li>
            );
          })}
          <li>
            <button type="button" className="v12-bottom__item" data-active={moreActive || undefined} aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)}>
              <span className="v12-bottom__icon" aria-hidden="true"><Menu /></span>
              <span className="v12-bottom__label">{MOBILE_LABELS[lang].more}</span>
            </button>
          </li>
        </ul>
      </nav>
      <Dialog variant="sheet" open={open} onClose={() => setOpen(false)} title={copy.allAreas} closeLabel={copy.close} className="v12-root v12-more">
        <div className="v12-more__body">
          <Button variant="secondary" fullWidth leadingIcon={<Search />} onClick={() => { setOpen(false); setCommandOpen(true); }} className="v12-more__search">{copy.search}</Button>
          {visibleGroups(authenticated, showAdmin).map(group => (
            <NavSection key={group.id} title={group.labels[lang]}>
              {group.items.map(item => {
                const Icon = item.icon;
                return <NavItem key={item.id} label={item.labels[lang]} icon={<Icon />} active={item.id === activeTab} onClick={() => pick(item.id)} />;
              })}
            </NavSection>
          ))}
        </div>
      </Dialog>
    </>
  );
}

/* ------------------------------------------------------------------ footer */

/** Wraps the original footer markup (content unchanged) so it follows the V12 theme. */
export function FooterV12({ children }: React.PropsWithChildren) {
  return <div className="v12-root v12-footer">{children}</div>;
}
