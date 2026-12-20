import React, { useId } from 'react';
import { AlertCircle, Check, CheckCircle2, Clock3, Lightbulb, Lock, Sparkles, XCircle, Zap } from 'lucide-react';
import { Button } from './Button';
import { ProgressBar } from './Progress';
import { cx } from './utils';

/*
 * Brilliant-side learning components. Presentation only: they never grade,
 * call an API or decide progress. Callers pass state that comes from an
 * existing, verified source (or explicit demo data in the showcase).
 */

/* ---------------------------------------------------------------- formula */

/** Inline formula text with tabular numerals and tuned sub/superscripts, e.g. R<sub>A</sub>, ΣF<sub>x</sub>. */
export function Formula({ children, className }: { children: React.ReactNode; className?: string }) {
  return <span className={cx('v12-formula', className)}>{children}</span>;
}

/* ----------------------------------------------------------- answer input */

/**
 * Parses a decimal typed with either a dot or a comma ("4,5" or "4.5").
 * Returns null for empty or malformed input. Never evaluates expressions.
 */
export function parseDecimal(raw: string): number | null {
  const value = raw.trim().replace(/\s+/g, '').replace(',', '.');
  if (!/^[-+]?(\d+(\.\d*)?|\.\d+)([eE][-+]?\d+)?$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

export type FeedbackKind = 'correct' | 'incorrect' | 'hint' | 'pending';

export type AnswerInputProps = {
  label: React.ReactNode;
  value: string;
  onValueChange: (value: string) => void;
  /** Unit shown inside the field, localized by the caller ("кН" / "kN"). */
  unit: string;
  /** Visual state supplied by the caller; the component never decides correctness. */
  state?: 'idle' | FeedbackKind;
  /** Message shown when the typed text is not a number. */
  formatError?: string;
  hint?: React.ReactNode;
  id?: string;
  disabled?: boolean;
  className?: string;
};

export function AnswerInput({ label, value, onValueChange, unit, state = 'idle', formatError, hint, id, disabled, className }: AnswerInputProps) {
  const generated = useId();
  const inputId = id ?? `v12-answer-${generated}`;
  const malformed = value.trim() !== '' && parseDecimal(value) === null;
  const errorId = malformed && formatError ? `${inputId}-error` : undefined;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const StateIcon = state === 'correct' ? CheckCircle2 : state === 'incorrect' ? XCircle : state === 'pending' ? Clock3 : null;
  return (
    <div className={cx('v12-answer', `v12-answer--${malformed ? 'invalid' : state}`, className)}>
      <label className="v12-answer__label" htmlFor={inputId}>{label}</label>
      <div className="v12-answer__control">
        <input
          id={inputId}
          className="v12-answer__input v12-numeric"
          value={value}
          inputMode="decimal"
          autoComplete="off"
          spellCheck={false}
          disabled={disabled}
          aria-invalid={malformed || state === 'incorrect' || undefined}
          aria-describedby={[errorId, hintId].filter(Boolean).join(' ') || undefined}
          onChange={event => onValueChange(event.target.value)}
        />
        <span className="v12-answer__unit">{unit}</span>
        {StateIcon && <span className="v12-answer__state" aria-hidden="true"><StateIcon /></span>}
      </div>
      {errorId && <p id={errorId} className="v12-answer__error"><AlertCircle aria-hidden="true" />{formatError}</p>}
      {hint && <p id={hintId} className="v12-answer__hint">{hint}</p>}
    </div>
  );
}

/* -------------------------------------------------------------- feedback */

const FEEDBACK_ICON: Record<FeedbackKind, React.ComponentType<{ 'aria-hidden'?: 'true' }>> = {
  correct: CheckCircle2,
  incorrect: XCircle,
  hint: Lightbulb,
  pending: Clock3,
};

/** Result of a check, announced politely. Text carries the meaning; colour supports it. */
export function AnswerFeedback({ kind, title, children, action, className }: { kind: FeedbackKind; title: React.ReactNode; children?: React.ReactNode; action?: React.ReactNode; className?: string }) {
  const Icon = FEEDBACK_ICON[kind];
  return (
    <div className={cx('v12-feedback', `v12-feedback--${kind}`, className)} role="status">
      <span className="v12-feedback__icon"><Icon aria-hidden="true" /></span>
      <div className="v12-feedback__content">
        <p className="v12-feedback__title">{title}</p>
        {children && <div className="v12-feedback__body">{children}</div>}
        {action && <div className="v12-feedback__action">{action}</div>}
      </div>
    </div>
  );
}

/* --------------------------------------------------------- solution step */

export type SolutionStepState = 'done' | 'current' | 'locked' | 'error';

export type SolutionStepProps = {
  index: number;
  title: React.ReactNode;
  state: SolutionStepState;
  /** Screen-reader state names, localized by the caller. */
  stateLabels: Record<SolutionStepState, string>;
  summary?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
};

/** One step of a worked solution. Body content is shown only for current and error steps. */
export function SolutionStep({ index, title, state, stateLabels, summary, children, className }: SolutionStepProps) {
  const open = state === 'current' || state === 'error';
  const marker = state === 'done' ? <Check /> : state === 'locked' ? <Lock /> : state === 'error' ? <AlertCircle /> : <span className="v12-numeric">{index}</span>;
  return (
    <li className={cx('v12-solution-step', `v12-solution-step--${state}`, className)} aria-current={state === 'current' ? 'step' : undefined}>
      <span className="v12-solution-step__marker" aria-hidden="true">{marker}</span>
      <div className="v12-solution-step__main">
        <div className="v12-solution-step__header">
          <p className="v12-solution-step__title">
            {title}
            <span className="v12-visually-hidden">, {stateLabels[state]}</span>
          </p>
          {state !== 'current' && <span className="v12-solution-step__badge" aria-hidden="true">{stateLabels[state]}</span>}
        </div>
        {summary && !open && <p className="v12-solution-step__summary">{summary}</p>}
        {open && children && <div className="v12-solution-step__body">{children}</div>}
      </div>
    </li>
  );
}

export function SolutionSteps({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return <ol className={cx('v12-solution-steps', className)} aria-label={label}>{children}</ol>;
}

/* ------------------------------------------------------- tutor hint panel */

export type TutorHint = { id: string; text: React.ReactNode };

export type TutorHintPanelProps = {
  title: string;
  /** Hints already revealed by the existing Tutor flow, in order. */
  hints: TutorHint[];
  /** Total hints the existing contract says are available, if known. */
  total?: number;
  hintLabel: (index: number, total?: number) => string;
  note?: React.ReactNode;
  emptyText: React.ReactNode;
  onRequestHint?: () => void;
  requestLabel?: string;
  requestDisabled?: boolean;
  headingLevel?: 2 | 3;
  /** Inside a Dialog/Sheet that already shows the title: hide the visual heading. */
  embedded?: boolean;
  className?: string;
};

/** Teal Tutor surface listing revealed hints. Used as a desktop side panel or inside a mobile Sheet. */
export function TutorHintPanel({ title, hints, total, hintLabel, note, emptyText, onRequestHint, requestLabel, requestDisabled, headingLevel = 2, embedded = false, className }: TutorHintPanelProps) {
  const Heading = `h${headingLevel}` as 'h2';
  const headingId = useId();
  return (
    <section className={cx('v12-tutor-panel', embedded && 'v12-tutor-panel--embedded', className)} aria-labelledby={headingId}>
      <header className="v12-tutor-panel__header">
        <span className="v12-tutor-panel__avatar" aria-hidden="true"><Sparkles /></span>
        <Heading id={headingId} className={cx('v12-tutor-panel__title', embedded && 'v12-visually-hidden')}>{title}</Heading>
        {embedded && <span className="v12-tutor-panel__title" aria-hidden="true" />}
        {total !== undefined && <span className="v12-tutor-panel__count v12-numeric">{hints.length} / {total}</span>}
      </header>
      {hints.length === 0
        ? <p className="v12-tutor-panel__empty">{emptyText}</p>
        : (
          <ol className="v12-tutor-panel__hints" role="list">
            {hints.map((hint, index) => (
              <li key={hint.id} className="v12-tutor-hint">
                <p className="v12-tutor-hint__label">{hintLabel(index + 1, total)}</p>
                <div className="v12-tutor-hint__text">{hint.text}</div>
              </li>
            ))}
          </ol>
        )}
      {onRequestHint && requestLabel && (
        <Button variant="secondary" className="v12-tutor-panel__request" leadingIcon={<Lightbulb />} onClick={onRequestHint} disabled={requestDisabled}>
          {requestLabel}
        </Button>
      )}
      {note && <p className="v12-tutor-panel__note">{note}</p>}
    </section>
  );
}

/* ------------------------------------------------------------ quest card */

export type QuestStatus = 'available' | 'active' | 'completed' | 'locked';

export type QuestCardProps = {
  title: React.ReactNode;
  description?: React.ReactNode;
  category?: React.ReactNode;
  rewardXp: number;
  rewardLabel?: string;
  progress?: { value: number; max: number; label: string; valueText: string };
  status: QuestStatus;
  statusLabel: string;
  action?: React.ReactNode;
  headingLevel?: 3 | 4;
  className?: string;
};

export function QuestCard({ title, description, category, rewardXp, rewardLabel, progress, status, statusLabel, action, headingLevel = 3, className }: QuestCardProps) {
  const Heading = `h${headingLevel}` as 'h3';
  return (
    <article className={cx('v12-quest', `v12-quest--${status}`, className)}>
      <div className="v12-quest__top">
        {category && <span className="v12-quest__category">{category}</span>}
        <span className="v12-quest__reward" aria-label={rewardLabel}>
          <Zap aria-hidden="true" />
          <span className="v12-numeric">+{rewardXp} XP</span>
        </span>
      </div>
      <Heading className="v12-quest__title">{title}</Heading>
      {description && <p className="v12-quest__description">{description}</p>}
      {progress && <ProgressBar label={progress.label} valueText={progress.valueText} value={progress.value} max={progress.max} tone="reward" size="sm" />}
      <div className="v12-quest__footer">
        <span className="v12-quest__status">
          {status === 'completed' ? <CheckCircle2 aria-hidden="true" /> : status === 'locked' ? <Lock aria-hidden="true" /> : null}
          {statusLabel}
        </span>
        {action}
      </div>
    </article>
  );
}
