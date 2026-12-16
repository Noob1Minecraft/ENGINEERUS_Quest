import React, { forwardRef } from 'react';
import { LoaderCircle } from 'lucide-react';
import { cx } from './utils';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  leadingIcon?: React.ReactNode;
  trailingIcon?: React.ReactNode;
  /** Shows a spinner, sets aria-busy and blocks activation while keeping focus. */
  loading?: boolean;
  fullWidth?: boolean;
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', leadingIcon, trailingIcon, loading = false, fullWidth = false, className, children, disabled, type = 'button', onClick, ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cx('v12-button', `v12-button--${variant}`, `v12-button--${size}`, fullWidth && 'v12-button--full', className)}
      disabled={disabled}
      aria-busy={loading || undefined}
      aria-disabled={loading || undefined}
      onClick={event => {
        if (loading) { event.preventDefault(); return; }
        onClick?.(event);
      }}
      {...rest}
    >
      {loading
        ? <LoaderCircle className="v12-button__icon v12-spin" aria-hidden="true" />
        : leadingIcon && <span className="v12-button__icon" aria-hidden="true">{leadingIcon}</span>}
      {children != null && <span className="v12-button__label">{children}</span>}
      {trailingIcon && !loading && <span className="v12-button__icon v12-button__icon--trailing" aria-hidden="true">{trailingIcon}</span>}
    </button>
  );
});

export type IconButtonProps = Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'aria-label'> & {
  /** Accessible name. Required because the button has no visible text. */
  label: string;
  icon: React.ReactNode;
  variant?: Exclude<ButtonVariant, 'danger'>;
  size?: ButtonSize;
  pressed?: boolean;
};

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  { label, icon, variant = 'ghost', size = 'md', pressed, className, type = 'button', ...rest },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      aria-pressed={pressed}
      className={cx('v12-icon-button', `v12-button--${variant}`, `v12-icon-button--${size}`, className)}
      {...rest}
    >
      <span className="v12-button__icon" aria-hidden="true">{icon}</span>
    </button>
  );
});

/** Keyboard shortcut hint. */
export function Kbd({ children }: { children: React.ReactNode }) {
  return <kbd className="v12-kbd">{children}</kbd>;
}
