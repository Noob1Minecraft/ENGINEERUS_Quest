import React from 'react';
import { cx, type Tone } from './utils';

export type BadgeProps = {
  tone?: Tone;
  variant?: 'subtle' | 'outline' | 'solid';
  size?: 'sm' | 'md';
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
};

export function Badge({ tone = 'neutral', variant = 'subtle', size = 'md', icon, children, className }: BadgeProps) {
  return (
    <span className={cx('v12-badge', `v12-badge--${tone}`, `v12-badge--${variant}`, `v12-badge--${size}`, className)}>
      {icon && <span className="v12-badge__icon" aria-hidden="true">{icon}</span>}
      {children}
    </span>
  );
}

export type StatusKind = 'neutral' | 'active' | 'processing' | 'success' | 'warning' | 'error';

/** A coloured dot plus a text label. The label always carries the meaning; colour is supplementary. */
export function StatusIndicator({ status, children, className }: { status: StatusKind; children: React.ReactNode; className?: string }) {
  return (
    <span className={cx('v12-status', `v12-status--${status}`, className)}>
      <span className="v12-status__dot" aria-hidden="true" />
      <span className="v12-status__label">{children}</span>
    </span>
  );
}

export function Avatar({ name, size = 'md', className }: { name: string; size?: 'sm' | 'md' | 'lg'; className?: string }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase() ?? '').join('');
  return <span className={cx('v12-avatar', `v12-avatar--${size}`, className)} aria-hidden="true">{initials}</span>;
}
