import React, { useRef } from 'react';
import { Check } from 'lucide-react';
import { cx, rovingIndex } from './utils';

export type ChipOption = { value: string; label: React.ReactNode; count?: number };

/**
 * Single-choice filter chips that wrap onto several lines (unlike
 * SegmentedControl). Radio-group semantics with roving focus; arrow keys move
 * and select, Home/End jump.
 */
export function ChipGroup({ label, options, value, onValueChange, className }: {
  label: string;
  options: ChipOption[];
  value: string;
  onValueChange: (value: string) => void;
  className?: string;
}) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const current = Math.max(0, options.findIndex(option => option.value === value));
  return (
    <div className={cx('v12-chips', className)} role="radiogroup" aria-label={label}>
      {options.map((option, index) => {
        const checked = option.value === value;
        return (
          <button
            key={option.value}
            ref={element => { refs.current[index] = element; }}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={index === current ? 0 : -1}
            className="v12-chip"
            onClick={() => onValueChange(option.value)}
            onKeyDown={event => {
              const next = rovingIndex(event.key, index, options.length);
              if (next === null) return;
              event.preventDefault();
              onValueChange(options[next].value);
              refs.current[next]?.focus();
            }}
          >
            {checked && <Check className="v12-chip__check" aria-hidden="true" />}
            <span>{option.label}</span>
            {option.count !== undefined && <span className="v12-chip__count v12-numeric">{option.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
