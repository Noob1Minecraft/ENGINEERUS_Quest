import React, { forwardRef, useId } from 'react';
import { AlertCircle, Check, ChevronDown } from 'lucide-react';
import { cx } from './utils';

type FieldChrome = {
  label: React.ReactNode;
  hint?: React.ReactNode;
  /** Error text. Presence marks the control invalid and links the message. */
  error?: React.ReactNode;
  /** Visually hides the label while keeping it as the accessible name. */
  hideLabel?: boolean;
  optionalLabel?: string;
};

function useFieldIds(id: string | undefined, hint: unknown, error: unknown) {
  const generated = useId();
  const controlId = id ?? `v12-field-${generated}`;
  const hintId = hint ? `${controlId}-hint` : undefined;
  const errorId = error ? `${controlId}-error` : undefined;
  return { controlId, describedBy: [errorId, hintId].filter(Boolean).join(' ') || undefined, hintId, errorId };
}

function FieldFrame({ controlId, label, hint, error, hintId, errorId, hideLabel, optionalLabel, required, children, className }: FieldChrome & {
  controlId: string; hintId?: string; errorId?: string; required?: boolean; children: React.ReactNode; className?: string;
}) {
  return (
    <div className={cx('v12-field', error && 'v12-field--invalid', className)}>
      <label htmlFor={controlId} className={cx('v12-field__label', hideLabel && 'v12-visually-hidden')}>
        {label}
        {!required && optionalLabel && <span className="v12-field__optional">{optionalLabel}</span>}
      </label>
      {children}
      {error && (
        <p id={errorId} className="v12-field__error">
          <AlertCircle aria-hidden="true" />
          <span>{error}</span>
        </p>
      )}
      {hint && <p id={hintId} className="v12-field__hint">{hint}</p>}
    </div>
  );
}

export type InputProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'> & FieldChrome & {
  leadingIcon?: React.ReactNode;
  /** Short unit or suffix shown inside the control, e.g. "kN". */
  suffix?: React.ReactNode;
  size?: 'md' | 'lg';
};

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { id, label, hint, error, hideLabel, optionalLabel, leadingIcon, suffix, size = 'md', className, required, ...rest },
  ref,
) {
  const ids = useFieldIds(id, hint, error);
  return (
    <FieldFrame {...ids} label={label} hint={hint} error={error} hideLabel={hideLabel} optionalLabel={optionalLabel} required={required} className={className}>
      <span className={cx('v12-control', `v12-control--${size}`, leadingIcon && 'v12-control--with-leading', suffix && 'v12-control--with-suffix')}>
        {leadingIcon && <span className="v12-control__leading" aria-hidden="true">{leadingIcon}</span>}
        <input
          ref={ref}
          id={ids.controlId}
          className="v12-control__input"
          aria-invalid={error ? true : undefined}
          aria-describedby={ids.describedBy}
          required={required}
          {...rest}
        />
        {suffix && <span className="v12-control__suffix">{suffix}</span>}
      </span>
    </FieldFrame>
  );
});

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & FieldChrome;

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { id, label, hint, error, hideLabel, optionalLabel, className, required, rows = 4, ...rest },
  ref,
) {
  const ids = useFieldIds(id, hint, error);
  return (
    <FieldFrame {...ids} label={label} hint={hint} error={error} hideLabel={hideLabel} optionalLabel={optionalLabel} required={required} className={className}>
      <span className="v12-control v12-control--multiline">
        <textarea
          ref={ref}
          id={ids.controlId}
          rows={rows}
          className="v12-control__input"
          aria-invalid={error ? true : undefined}
          aria-describedby={ids.describedBy}
          required={required}
          {...rest}
        />
      </span>
    </FieldFrame>
  );
});

export type SelectProps = Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'size'> & FieldChrome & {
  options: Array<{ value: string; label: string; disabled?: boolean }>;
  placeholder?: string;
  size?: 'md' | 'lg';
};

/** Native select for full keyboard, screen-reader and mobile picker support. */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { id, label, hint, error, hideLabel, optionalLabel, options, placeholder, size = 'md', className, required, ...rest },
  ref,
) {
  const ids = useFieldIds(id, hint, error);
  return (
    <FieldFrame {...ids} label={label} hint={hint} error={error} hideLabel={hideLabel} optionalLabel={optionalLabel} required={required} className={className}>
      <span className={cx('v12-control', `v12-control--${size}`, 'v12-control--select')}>
        <select
          ref={ref}
          id={ids.controlId}
          className="v12-control__input"
          aria-invalid={error ? true : undefined}
          aria-describedby={ids.describedBy}
          required={required}
          {...rest}
        >
          {placeholder && <option value="" disabled>{placeholder}</option>}
          {options.map(option => <option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>)}
        </select>
        <ChevronDown className="v12-control__chevron" aria-hidden="true" />
      </span>
    </FieldFrame>
  );
});

export type CheckboxProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label: React.ReactNode;
  description?: React.ReactNode;
};

/** Native checkbox. The whole label row is the click and touch target. */
export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox({ id, label, description, className, ...rest }, ref) {
  const generated = useId();
  const controlId = id ?? `v12-check-${generated}`;
  const descriptionId = description ? `${controlId}-description` : undefined;
  return (
    <label htmlFor={controlId} className={cx('v12-choice', rest.disabled && 'v12-choice--disabled', className)}>
      <span className="v12-checkbox">
        <input ref={ref} id={controlId} type="checkbox" className="v12-checkbox__input" aria-describedby={descriptionId} {...rest} />
        <Check className="v12-checkbox__mark" aria-hidden="true" />
      </span>
      <span className="v12-choice__text">
        <span className="v12-choice__label">{label}</span>
        {description && <span id={descriptionId} className="v12-choice__description">{description}</span>}
      </span>
    </label>
  );
});

export type SwitchProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type' | 'role'> & {
  label: React.ReactNode;
  description?: React.ReactNode;
};

/** Native checkbox exposed with role="switch" for an immediate on/off setting. */
export const Switch = forwardRef<HTMLInputElement, SwitchProps>(function Switch({ id, label, description, className, ...rest }, ref) {
  const generated = useId();
  const controlId = id ?? `v12-switch-${generated}`;
  const descriptionId = description ? `${controlId}-description` : undefined;
  return (
    <label htmlFor={controlId} className={cx('v12-choice', 'v12-choice--switch', rest.disabled && 'v12-choice--disabled', className)}>
      <span className="v12-choice__text">
        <span className="v12-choice__label">{label}</span>
        {description && <span id={descriptionId} className="v12-choice__description">{description}</span>}
      </span>
      <span className="v12-switch">
        <input ref={ref} id={controlId} type="checkbox" role="switch" className="v12-switch__input" aria-describedby={descriptionId} {...rest} />
        <span className="v12-switch__thumb" aria-hidden="true" />
      </span>
    </label>
  );
});
