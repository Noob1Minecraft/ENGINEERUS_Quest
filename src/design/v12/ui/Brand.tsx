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
// Downscaled copies of the same official artwork (same square proportions, so the CSS crop is identical):
// the browser picks the smallest sufficient file instead of always loading the 500 px PNG.
const LOGO_SRCSET = '/brand/engineerus-logo-256.webp 256w, /brand/engineerus-logo-500.webp 500w';

export function BrandLogo({ size = 56, className }: { size?: number; className?: string }) {
  return (
    <span className={cx('v12-brand-logo', className)} style={{ width: size, height: size }}>
      <img src={LOGO_SRC} srcSet={LOGO_SRCSET} sizes={`${Math.ceil(size * 1.28)}px`} width={500} height={500} alt="Engineerus Quest" decoding="async" />
    </span>
  );
}

export function BrandMark({ showName = true, subtitle, size = 'md', className }: { showName?: boolean; subtitle?: string; size?: 'sm' | 'md'; className?: string }) {
  return (
    <span className={cx('v12-brand-mark', `v12-brand-mark--${size}`, className)}>
      <span className="v12-brand-mark__symbol">
        <img src={LOGO_SRC} srcSet={LOGO_SRCSET} sizes={size === 'sm' ? '104px' : '130px'} width={500} height={500} alt={showName ? '' : 'Engineerus Quest'} decoding="async" />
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
