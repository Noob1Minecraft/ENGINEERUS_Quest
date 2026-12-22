import React, { useRef } from 'react';
import { cx, rovingIndex } from './utils';

export type TabItem = { id: string; label: React.ReactNode; icon?: React.ReactNode; count?: number; disabled?: boolean };

export type TabsProps = {
  /** Prefix for tab and panel element ids; must be unique on the page. */
  id: string;
  label: string;
  items: TabItem[];
  value: string;
  onValueChange: (id: string) => void;
  className?: string;
};

export const tabId = (base: string, item: string) => `${base}-tab-${item}`;
export const tabPanelId = (base: string, item: string) => `${base}-panel-${item}`;

/** WAI-ARIA tabs with automatic activation and roving focus. */
export function Tabs({ id, label, items, value, onValueChange, className }: TabsProps) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const enabled = items.filter(item => !item.disabled);
  const onKeyDown = (event: React.KeyboardEvent, itemId: string) => {
    const index = enabled.findIndex(item => item.id === itemId);
    const next = rovingIndex(event.key, index, enabled.length);
    if (next === null) return;
    event.preventDefault();
    const target = enabled[next];
    onValueChange(target.id);
    refs.current[items.indexOf(target)]?.focus();
  };
  return (
    <div className={cx('v12-tabs', className)} role="tablist" aria-label={label}>
      {items.map((item, index) => {
        const selected = item.id === value;
        return (
          <button
            key={item.id}
            ref={element => { refs.current[index] = element; }}
            type="button"
            role="tab"
            id={tabId(id, item.id)}
            aria-selected={selected}
            aria-controls={tabPanelId(id, item.id)}
            tabIndex={selected ? 0 : -1}
            disabled={item.disabled}
            className="v12-tab"
            onClick={() => onValueChange(item.id)}
            onKeyDown={event => onKeyDown(event, item.id)}
          >
            {item.icon && <span className="v12-tab__icon" aria-hidden="true">{item.icon}</span>}
            <span>{item.label}</span>
            {item.count !== undefined && <span className="v12-tab__count v12-numeric">{item.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function TabPanel({ tabsId, item, value, children, className }: { tabsId: string; item: string; value: string; children: React.ReactNode; className?: string }) {
  return (
    <div
      role="tabpanel"
      id={tabPanelId(tabsId, item)}
      aria-labelledby={tabId(tabsId, item)}
      hidden={item !== value}
      tabIndex={0}
      className={cx('v12-tab-panel', className)}
    >
      {item === value && children}
    </div>
  );
}

export type SegmentOption = { value: string; label: React.ReactNode; icon?: React.ReactNode; ariaLabel?: string };

/** Single-choice control rendered as a radio group with roving focus. */
export function SegmentedControl({ label, options, value, onValueChange, size = 'md', className }: {
  label: string;
  options: SegmentOption[];
  value: string;
  onValueChange: (value: string) => void;
  size?: 'sm' | 'md';
  className?: string;
}) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const current = Math.max(0, options.findIndex(option => option.value === value));
  return (
    <div className={cx('v12-segmented', `v12-segmented--${size}`, className)} role="radiogroup" aria-label={label}>
      {options.map((option, index) => {
        const checked = option.value === value;
        return (
          <button
            key={option.value}
            ref={element => { refs.current[index] = element; }}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={option.ariaLabel}
            tabIndex={index === current ? 0 : -1}
            className="v12-segment"
            onClick={() => onValueChange(option.value)}
            onKeyDown={event => {
              const next = rovingIndex(event.key, index, options.length);
              if (next === null) return;
              event.preventDefault();
              onValueChange(options[next].value);
              refs.current[next]?.focus();
            }}
          >
            {option.icon && <span className="v12-segment__icon" aria-hidden="true">{option.icon}</span>}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
