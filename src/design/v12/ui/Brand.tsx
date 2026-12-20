import React from 'react';
import { cx } from './utils';

/**
 * Official Engineerus Quest artwork, reused without modification.
 *
 * The only asset is /brand/engineerus-logo-transparent.png (500×500). Its
 * wordmark is dark grey, which is unreadable on the dark theme, so:
 *  - BrandLogo shows the complete official logo on a light plate (both themes);
 *  - BrandMark crops the same file to its gear symbol with CSS (no pixels are
 *    altered or redrawn) and pairs it with the product name as live text.
 */
const LOGO_SRC = '/brand/engineerus-logo-transparent.png';

export function BrandLogo({ size = 56, className }: { size?: number; className?: string }) {
  return (
    <span className={cx('v12-brand-logo', className)} style={{ width: size, height: size }}>
      <img src={LOGO_SRC} width={500} height={500} alt="Engineerus Quest" decoding="async" />
    </span>
  );
}

export function BrandMark({ showName = true, subtitle, size = 'md', className }: { showName?: boolean; subtitle?: string; size?: 'sm' | 'md'; className?: string }) {
  return (
    <span className={cx('v12-brand-mark', `v12-brand-mark--${size}`, className)}>
      <span className="v12-brand-mark__symbol">
        <img src={LOGO_SRC} width={500} height={500} alt={showName ? '' : 'Engineerus Quest'} decoding="async" />
      </span>
      {showName && (
        <span className="v12-brand-mark__text">
          <span className="v12-brand-mark__name">Engineerus Quest</span>
          {subtitle && <span className="v12-brand-mark__subtitle">{subtitle}</span>}
        </span>
      )}
    </span>
  );
}
