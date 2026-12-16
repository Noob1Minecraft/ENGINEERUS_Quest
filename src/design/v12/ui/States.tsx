import React from 'react';
import { AlertOctagon, LoaderCircle } from 'lucide-react';
import { cx } from './utils';

export function Spinner({ label, size = 'md' }: { label?: string; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <span className={cx('v12-spinner', `v12-spinner--${size}`)} role={label ? 'status' : undefined}>
      <LoaderCircle className="v12-spin" aria-hidden="true" />
      {label && <span className="v12-visually-hidden">{label}</span>}
    </span>
  );
}

export type EmptyStateProps = {
  icon?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  headingLevel?: 2 | 3 | 4;
  compact?: boolean;
  className?: string;
};

export function EmptyState({ icon, title, description, actions, headingLevel = 3, compact = false, className }: EmptyStateProps) {
  const Heading = `h${headingLevel}` as 'h3';
  return (
    <div className={cx('v12-empty', compact && 'v12-empty--compact', className)}>
      {icon && <div className="v12-empty__art v12-blueprint" aria-hidden="true"><span className="v12-empty__icon">{icon}</span></div>}
      <Heading className="v12-empty__title">{title}</Heading>
      {description && <p className="v12-empty__description">{description}</p>}
      {actions && <div className="v12-empty__actions">{actions}</div>}
    </div>
  );
}

export function LoadingState({ label, description, className }: { label: string; description?: React.ReactNode; className?: string }) {
  return (
    <div className={cx('v12-loading', className)} role="status" aria-live="polite">
      <LoaderCircle className="v12-loading__icon v12-spin" aria-hidden="true" />
      <div>
        <p className="v12-loading__label">{label}</p>
        {description && <p className="v12-loading__description">{description}</p>}
      </div>
    </div>
  );
}

export function Skeleton({ width, height = 12, radius = 'sm', className }: { width?: number | string; height?: number | string; radius?: 'sm' | 'md' | 'full'; className?: string }) {
  return <span className={cx('v12-skeleton', `v12-skeleton--${radius}`, className)} style={{ width, height }} aria-hidden="true" />;
}

/** Placeholder for a list while it loads. Announces the label once. */
export function SkeletonList({ rows = 3, label }: { rows?: number; label: string }) {
  return (
    <div className="v12-skeleton-list" role="status" aria-label={label}>
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="v12-skeleton-list__row">
          <Skeleton width={32} height={32} radius="md" />
          <div className="v12-skeleton-list__text">
            <Skeleton width={`${62 - index * 9}%`} height={12} />
            <Skeleton width={`${38 + index * 6}%`} height={10} />
          </div>
          <Skeleton width={48} height={10} />
        </div>
      ))}
    </div>
  );
}

export type ErrorStateProps = {
  title: React.ReactNode;
  description?: React.ReactNode;
  action?: React.ReactNode;
  /** Optional technical details revealed on demand (never secrets or tokens). */
  details?: { summary: string; content: React.ReactNode };
  live?: boolean;
  className?: string;
};

export function ErrorState({ title, description, action, details, live = true, className }: ErrorStateProps) {
  return (
    <div className={cx('v12-error-state', className)} role={live ? 'alert' : undefined}>
      <span className="v12-error-state__icon"><AlertOctagon aria-hidden="true" /></span>
      <div className="v12-error-state__content">
        <p className="v12-error-state__title">{title}</p>
        {description && <p className="v12-error-state__description">{description}</p>}
        {action && <div className="v12-error-state__action">{action}</div>}
        {details && (
          <details className="v12-error-state__details">
            <summary>{details.summary}</summary>
            <pre className="v12-mono">{details.content}</pre>
          </details>
        )}
      </div>
    </div>
  );
}
