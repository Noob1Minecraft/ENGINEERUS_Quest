import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { cx, rovingIndex, useDismiss } from './utils';

export type MenuItem =
  | { type?: 'item'; id: string; label: string; icon?: React.ReactNode; shortcut?: string; danger?: boolean; disabled?: boolean; onSelect: () => void }
  | { type: 'radio'; id: string; label: string; checked: boolean; disabled?: boolean; onSelect: () => void }
  | { type: 'separator'; id: string }
  | { type: 'label'; id: string; label: string };

type Actionable = Exclude<MenuItem, { type: 'separator' } | { type: 'label' }>;
const isActionable = (item: MenuItem): item is Actionable => item.type !== 'separator' && item.type !== 'label';

export type DropdownMenuProps = {
  /** Renders the trigger; spread the given props onto a button. */
  trigger: (props: React.ButtonHTMLAttributes<HTMLButtonElement> & { ref: React.Ref<HTMLButtonElement> }) => React.ReactNode;
  items: MenuItem[];
  label: string;
  align?: 'start' | 'end';
  className?: string;
};

/** WAI-ARIA menu button: arrow keys, Home/End, typeahead, Escape and Tab close. */
export function DropdownMenu({ trigger, items, label, align = 'start', className }: DropdownMenuProps) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const menuId = useId();
  const actionable = items.filter(isActionable).filter(item => !item.disabled);

  const close = useCallback((restoreFocus: boolean) => {
    setOpen(false);
    if (restoreFocus) triggerRef.current?.focus();
  }, []);

  useDismiss(open, [triggerRef, menuRef], () => close(false));

  useEffect(() => {
    if (open) itemRefs.current[active]?.focus();
  }, [open, active]);

  const openAt = (index: number) => { setActive(index); setOpen(true); };

  const onMenuKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') { event.preventDefault(); close(true); return; }
    if (event.key === 'Tab') { close(false); return; }
    const next = rovingIndex(event.key, active, actionable.length, 'vertical');
    if (next !== null) { event.preventDefault(); setActive(next); return; }
    if (event.key.length === 1 && /\S/.test(event.key)) {
      const key = event.key.toLocaleLowerCase();
      const start = (active + 1) % actionable.length;
      const ordered = [...actionable.slice(start), ...actionable.slice(0, start)];
      const match = ordered.find(item => item.label.toLocaleLowerCase().startsWith(key));
      if (match) setActive(actionable.indexOf(match));
    }
  };

  let actionIndex = -1;
  return (
    <div className={cx('v12-menu-anchor', className)}>
      {trigger({
        ref: triggerRef,
        'aria-haspopup': 'menu',
        'aria-expanded': open,
        'aria-controls': open ? menuId : undefined,
        onClick: () => (open ? close(false) : openAt(0)),
        onKeyDown: event => {
          if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openAt(0); }
          if (event.key === 'ArrowUp') { event.preventDefault(); openAt(actionable.length - 1); }
        },
      })}
      {open && (
        <div ref={menuRef} id={menuId} role="menu" aria-label={label} className={cx('v12-menu', `v12-menu--${align}`)} onKeyDown={onMenuKeyDown}>
          {items.map(item => {
            if (item.type === 'separator') return <div key={item.id} role="separator" className="v12-menu__separator" />;
            if (item.type === 'label') return <div key={item.id} className="v12-menu__label" role="presentation">{item.label}</div>;
            const enabledIndex = item.disabled ? -1 : ++actionIndex;
            const radio = item.type === 'radio';
            return (
              <button
                key={item.id}
                ref={element => { if (enabledIndex >= 0) itemRefs.current[enabledIndex] = element; }}
                type="button"
                role={radio ? 'menuitemradio' : 'menuitem'}
                aria-checked={radio ? item.checked : undefined}
                aria-disabled={item.disabled || undefined}
                tabIndex={enabledIndex === active ? 0 : -1}
                className={cx('v12-menu__item', !radio && item.danger && 'v12-menu__item--danger')}
                onMouseMove={() => { if (enabledIndex >= 0 && enabledIndex !== active) setActive(enabledIndex); }}
                onClick={() => {
                  if (item.disabled) return;
                  close(true);
                  item.onSelect();
                }}
              >
                <span className="v12-menu__icon" aria-hidden="true">{radio ? (item.checked && <Check />) : item.icon}</span>
                <span className="v12-menu__text">{item.label}</span>
                {!radio && item.shortcut && <kbd className="v12-kbd v12-menu__shortcut">{item.shortcut}</kbd>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
