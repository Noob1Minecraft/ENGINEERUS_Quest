import React, { cloneElement, useEffect, useId, useRef, useState } from 'react';
import { cx } from './utils';

export type TooltipProps = {
  content: React.ReactNode;
  children: React.ReactElement<React.HTMLAttributes<HTMLElement>>;
  side?: 'top' | 'bottom';
  /** Horizontal alignment to the trigger; use 'end' near the right viewport edge. */
  align?: 'center' | 'start' | 'end';
  delay?: number;
  className?: string;
};

/**
 * Supplementary description shown on hover (after a delay) and immediately on
 * keyboard focus. It stays open while hovered, and Escape dismisses it
 * (WCAG 1.4.13). Never put essential information or controls in a tooltip.
 */
export function Tooltip({ content, children, side = 'top', align = 'center', delay = 450, className }: TooltipProps) {
  const [open, setOpen] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  const id = useId();

  const clear = () => window.clearTimeout(timer.current);
  const show = (immediate: boolean) => {
    clear();
    if (immediate) setOpen(true);
    else timer.current = window.setTimeout(() => setOpen(true), delay);
  };
  const hide = () => { clear(); setOpen(false); };

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => clear, []);

  const child = cloneElement(children, {
    'aria-describedby': cx(children.props['aria-describedby'], open && id) || undefined,
    onFocus: (event: React.FocusEvent<HTMLElement>) => { children.props.onFocus?.(event); if (event.currentTarget.matches(':focus-visible')) show(true); },
    onBlur: (event: React.FocusEvent<HTMLElement>) => { children.props.onBlur?.(event); hide(); },
  });

  return (
    <span className={cx('v12-tooltip-anchor', className)} onPointerEnter={() => show(false)} onPointerLeave={hide}>
      {child}
      {open && <span role="tooltip" id={id} className={cx('v12-tooltip', `v12-tooltip--${side}`, `v12-tooltip--align-${align}`)}>{content}</span>}
    </span>
  );
}
