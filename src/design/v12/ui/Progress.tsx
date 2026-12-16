import React from 'react';
import { Check } from 'lucide-react';
import { cx } from './utils';

export type ProgressTone = 'accent' | 'reward' | 'ai' | 'success';

const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), max);

export type ProgressBarProps = {
  /** Omit for an indeterminate bar. */
  value?: number;
  max?: number;
  label: string;
  /** Visible value text, e.g. "240 / 400 XP". Also used as aria-valuetext. */
  valueText?: string;
  showLabel?: boolean;
  tone?: ProgressTone;
  size?: 'sm' | 'md';
  className?: string;
};

export function ProgressBar({ value, max = 100, label, valueText, showLabel = true, tone = 'accent', size = 'md', className }: ProgressBarProps) {
  const determinate = value !== undefined;
  const ratio = determinate ? clamp(value, max) / max : 0;
  return (
    <div className={cx('v12-progress', `v12-progress--${tone}`, `v12-progress--${size}`, className)}>
      {showLabel && (
        <div className="v12-progress__labels">
          <span className="v12-progress__label">{label}</span>
          {valueText && <span className="v12-progress__value v12-numeric">{valueText}</span>}
        </div>
      )}
      <div
        className={cx('v12-progress__track', !determinate && 'v12-progress__track--indeterminate')}
        role="progressbar"
        aria-label={label}
        aria-valuemin={determinate ? 0 : undefined}
        aria-valuemax={determinate ? max : undefined}
        aria-valuenow={determinate ? clamp(value, max) : undefined}
        aria-valuetext={valueText}
      >
        <span className="v12-progress__fill" style={determinate ? { transform: `scaleX(${ratio})` } : undefined} />
      </div>
    </div>
  );
}

export type ProgressRingProps = {
  value: number;
  max?: number;
  label: string;
  valueText?: string;
  size?: number;
  strokeWidth?: number;
  tone?: ProgressTone;
  children?: React.ReactNode;
  className?: string;
};

export function ProgressRing({ value, max = 100, label, valueText, size = 72, strokeWidth = 6, tone = 'accent', children, className }: ProgressRingProps) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const ratio = clamp(value, max) / max;
  return (
    <div
      className={cx('v12-ring', `v12-ring--${tone}`, className)}
      style={{ width: size, height: size }}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={clamp(value, max)}
      aria-valuetext={valueText}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle className="v12-ring__track" cx={size / 2} cy={size / 2} r={radius} strokeWidth={strokeWidth} fill="none" />
        <circle
          className="v12-ring__fill"
          cx={size / 2}
          cy={size / 2}
          r={radius}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - ratio)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      {children && <span className="v12-ring__content" aria-hidden="true">{children}</span>}
    </div>
  );
}

export type Step = { id: string; label: React.ReactNode; description?: React.ReactNode };

export type StepProgressProps = {
  steps: Step[];
  /** Zero-based index of the current step. Steps before it are complete. */
  current: number;
  label: string;
  statusLabels: { complete: string; current: string; upcoming: string };
  orientation?: 'horizontal' | 'vertical';
  /** When provided, completed steps become buttons for revisiting. */
  onStepSelect?: (index: number) => void;
  className?: string;
};

export function StepProgress({ steps, current, label, statusLabels, orientation = 'horizontal', onStepSelect, className }: StepProgressProps) {
  return (
    <ol className={cx('v12-steps', `v12-steps--${orientation}`, className)} aria-label={label}>
      {steps.map((step, index) => {
        const state = index < current ? 'complete' : index === current ? 'current' : 'upcoming';
        const marker = (
          <span className="v12-steps__marker" aria-hidden="true">
            {state === 'complete' ? <Check /> : <span className="v12-numeric">{index + 1}</span>}
          </span>
        );
        const text = (
          <span className="v12-steps__text">
            <span className="v12-steps__label">{step.label}</span>
            {step.description && <span className="v12-steps__description">{step.description}</span>}
            <span className="v12-visually-hidden">, {statusLabels[state]}</span>
          </span>
        );
        return (
          <li key={step.id} className={cx('v12-steps__item', `v12-steps__item--${state}`)} aria-current={state === 'current' ? 'step' : undefined}>
            {state === 'complete' && onStepSelect
              ? <button type="button" className="v12-steps__button" onClick={() => onStepSelect(index)}>{marker}{text}</button>
              : <span className="v12-steps__button">{marker}{text}</span>}
          </li>
        );
      })}
    </ol>
  );
}
