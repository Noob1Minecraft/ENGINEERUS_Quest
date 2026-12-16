import React from 'react';
import { ChevronRight } from 'lucide-react';
import { cx } from './utils';

export type CardProps = React.HTMLAttributes<HTMLDivElement> & {
  padding?: 'none' | 'sm' | 'md' | 'lg';
  elevation?: 'flat' | 'raised';
  /** Adds hover affordance. Put the actual link or button inside the card. */
  interactive?: boolean;
  tone?: 'default' | 'accent' | 'reward' | 'ai';
};

export function Card({ padding = 'md', elevation = 'flat', interactive = false, tone = 'default', className, ...rest }: CardProps) {
  return (
    <div
      className={cx('v12-card', `v12-card--pad-${padding}`, `v12-card--${elevation}`, interactive && 'v12-card--interactive', tone !== 'default' && `v12-card--${tone}`, className)}
      {...rest}
    />
  );
}

export type PanelProps = Omit<React.HTMLAttributes<HTMLElement>, 'title'> & {
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  headingLevel?: 2 | 3 | 4;
  /** Removes body padding, e.g. for edge-to-edge lists. */
  flush?: boolean;
  footer?: React.ReactNode;
};

export function Panel({ title, description, actions, headingLevel = 2, flush = false, footer, className, children, id, ...rest }: PanelProps) {
  const Heading = `h${headingLevel}` as 'h2';
  const headingId = id ? `${id}-title` : undefined;
  return (
    <section className={cx('v12-panel', className)} aria-labelledby={title && headingId ? headingId : undefined} id={id} {...rest}>
      {(title || actions) && (
        <header className="v12-panel__header">
          <div className="v12-panel__heading">
            {title && <Heading id={headingId} className="v12-panel__title">{title}</Heading>}
            {description && <p className="v12-panel__description">{description}</p>}
          </div>
          {actions && <div className="v12-panel__actions">{actions}</div>}
        </header>
      )}
      <div className={cx('v12-panel__body', flush && 'v12-panel__body--flush')}>{children}</div>
      {footer && <footer className="v12-panel__footer">{footer}</footer>}
    </section>
  );
}

type ListRowBase = {
  title: React.ReactNode;
  description?: React.ReactNode;
  leading?: React.ReactNode;
  meta?: React.ReactNode;
  trailing?: React.ReactNode;
  /** Shows a chevron for rows that navigate. Defaults to true for interactive rows. */
  chevron?: boolean;
  selected?: boolean;
  className?: string;
};

export type ListRowProps = ListRowBase & (
  | { as?: 'div'; onClick?: never; href?: never }
  | { as: 'button'; onClick: () => void; href?: never; disabled?: boolean }
  | { as: 'a'; href: string; onClick?: never }
);

export function ListRow(props: ListRowProps) {
  const { title, description, leading, meta, trailing, selected, className } = props;
  const interactive = props.as === 'button' || props.as === 'a';
  const chevron = props.chevron ?? interactive;
  const content = (
    <>
      {leading && <span className="v12-list-row__leading" aria-hidden="true">{leading}</span>}
      <span className="v12-list-row__text">
        <span className="v12-list-row__title">{title}</span>
        {description && <span className="v12-list-row__description">{description}</span>}
      </span>
      {meta && <span className="v12-list-row__meta">{meta}</span>}
      {trailing && <span className="v12-list-row__trailing">{trailing}</span>}
      {chevron && <ChevronRight className="v12-list-row__chevron" aria-hidden="true" />}
    </>
  );
  const classes = cx('v12-list-row', interactive && 'v12-list-row--interactive', selected && 'v12-list-row--selected', className);
  if (props.as === 'button') {
    return <button type="button" className={classes} onClick={props.onClick} disabled={props.disabled} aria-current={selected || undefined}>{content}</button>;
  }
  if (props.as === 'a') {
    return <a className={classes} href={props.href} aria-current={selected ? 'page' : undefined}>{content}</a>;
  }
  return <div className={classes}>{content}</div>;
}

/** A plain list wrapper with dividers between rows. */
export function List({ children, label, className }: { children: React.ReactNode; label?: string; className?: string }) {
  return (
    <ul className={cx('v12-list', className)} role="list" aria-label={label}>
      {React.Children.map(children, child => child == null ? null : <li>{child}</li>)}
    </ul>
  );
}

export function Divider({ className }: { className?: string }) {
  return <hr className={cx('v12-divider', className)} />;
}
