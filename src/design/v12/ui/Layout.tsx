import React from 'react';
import { ChevronRight, TrendingDown, TrendingUp } from 'lucide-react';
import { cx } from './utils';

export type Crumb = { label: string; href?: string; onClick?: () => void };

export function Breadcrumbs({ items, label }: { items: Crumb[]; label: string }) {
  return (
    <nav aria-label={label} className="v12-breadcrumbs">
      <ol role="list" className="v12-breadcrumbs__list">
        {items.map((item, index) => {
          const last = index === items.length - 1;
          return (
            <li key={`${item.label}-${index}`} className="v12-breadcrumbs__item">
              {last
                ? <span aria-current="page">{item.label}</span>
                : item.href
                  ? <a href={item.href}>{item.label}</a>
                  : <button type="button" onClick={item.onClick}>{item.label}</button>}
              {!last && <ChevronRight className="v12-breadcrumbs__separator" aria-hidden="true" />}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export type PageHeaderProps = {
  title: React.ReactNode;
  eyebrow?: React.ReactNode;
  description?: React.ReactNode;
  breadcrumbs?: React.ReactNode;
  actions?: React.ReactNode;
  meta?: React.ReactNode;
  /** Tabs or filters rendered under the heading, separated by the page rule. */
  children?: React.ReactNode;
  headingId?: string;
  /** 1 for a real page; lower levels when a header is shown inside another page (e.g. a catalogue). */
  headingLevel?: 1 | 2 | 3;
  className?: string;
};

export function PageHeader({ title, eyebrow, description, breadcrumbs, actions, meta, children, headingId, headingLevel = 1, className }: PageHeaderProps) {
  const Heading = `h${headingLevel}` as 'h1';
  return (
    <header className={cx('v12-page-header', children && 'v12-page-header--with-nav', className)}>
      {breadcrumbs}
      <div className="v12-page-header__row">
        <div className="v12-page-header__heading">
          {eyebrow && <p className="v12-page-header__eyebrow">{eyebrow}</p>}
          <Heading id={headingId} className="v12-page-header__title">{title}</Heading>
          {description && <p className="v12-page-header__description">{description}</p>}
          {meta && <div className="v12-page-header__meta">{meta}</div>}
        </div>
        {actions && <div className="v12-page-header__actions">{actions}</div>}
      </div>
      {children && <div className="v12-page-header__nav">{children}</div>}
    </header>
  );
}

export type StatTileProps = {
  label: string;
  value: React.ReactNode;
  unit?: string;
  icon?: React.ReactNode;
  tone?: 'neutral' | 'accent' | 'reward' | 'ai' | 'success';
  delta?: { value: string; direction: 'up' | 'down' | 'flat'; label: string };
  footnote?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
};

export function StatTile({ label, value, unit, icon, tone = 'neutral', delta, footnote, children, className }: StatTileProps) {
  const DeltaIcon = delta?.direction === 'down' ? TrendingDown : TrendingUp;
  return (
    <div className={cx('v12-stat', `v12-stat--${tone}`, className)}>
      <div className="v12-stat__top">
        <p className="v12-stat__label">{label}</p>
        {icon && <span className="v12-stat__icon" aria-hidden="true">{icon}</span>}
      </div>
      <p className="v12-stat__value v12-numeric">
        {value}
        {unit && <span className="v12-stat__unit">{unit}</span>}
      </p>
      {delta && (
        <p className={cx('v12-stat__delta', `v12-stat__delta--${delta.direction}`)}>
          {delta.direction !== 'flat' && <DeltaIcon aria-hidden="true" />}
          <span className="v12-numeric">{delta.value}</span>
          <span className="v12-stat__delta-label">{delta.label}</span>
        </p>
      )}
      {children}
      {footnote && <p className="v12-stat__footnote">{footnote}</p>}
    </div>
  );
}

/* ------------------------------------------------------- navigation parts */

export function NavSection({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="v12-nav-section">
      {title && <p className="v12-nav-section__title">{title}</p>}
      <ul role="list" className="v12-nav-section__list">{children}</ul>
    </div>
  );
}

export type NavItemProps = {
  label: string;
  icon?: React.ReactNode;
  active?: boolean;
  badge?: React.ReactNode;
  onClick?: () => void;
  href?: string;
};

export function NavItem({ label, icon, active = false, badge, onClick, href }: NavItemProps) {
  const content = (
    <>
      {icon && <span className="v12-nav-item__icon" aria-hidden="true">{icon}</span>}
      <span className="v12-nav-item__label">{label}</span>
      {badge && <span className="v12-nav-item__badge">{badge}</span>}
    </>
  );
  return (
    <li>
      {href
        ? <a className="v12-nav-item" href={href} aria-current={active ? 'page' : undefined} onClick={onClick}>{content}</a>
        : <button type="button" className="v12-nav-item" aria-current={active ? 'page' : undefined} onClick={onClick}>{content}</button>}
    </li>
  );
}

export type TabBarItem = { id: string; label: string; icon: React.ReactNode };

/** Mobile bottom navigation: icon over a short label, active page marked. */
export function TabBar({ items, value, onValueChange, label, className }: { items: TabBarItem[]; value: string; onValueChange: (id: string) => void; label: string; className?: string }) {
  return (
    <nav aria-label={label} className={cx('v12-tab-bar', className)}>
      <ul role="list" className="v12-tab-bar__list">
        {items.map(item => (
          <li key={item.id}>
            <button type="button" className="v12-tab-bar__item" aria-current={item.id === value ? 'page' : undefined} onClick={() => onValueChange(item.id)}>
              <span className="v12-tab-bar__icon" aria-hidden="true">{item.icon}</span>
              <span className="v12-tab-bar__label">{item.label}</span>
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
