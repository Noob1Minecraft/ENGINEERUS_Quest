import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';
import { IconButton } from './Button';
import { cx } from './utils';

export type DialogProps = {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  children?: React.ReactNode;
  footer?: React.ReactNode;
  closeLabel: string;
  size?: 'sm' | 'md' | 'lg';
  /** Dialog is centred; sheet slides from the right edge (bottom edge on narrow screens). */
  variant?: 'dialog' | 'sheet';
  /** Close when the backdrop is clicked. Disable for forms with unsaved input. */
  dismissOnBackdrop?: boolean;
  className?: string;
};

/**
 * Modal built on the native <dialog> element: the browser provides the top
 * layer, inert background and initial focus. The `open` prop is the single
 * source of truth: Escape, the close button and the backdrop call onClose
 * synchronously, and the effect below opens/closes the element, locks scroll
 * and restores focus. The native "close" event is dispatched asynchronously
 * (it can arrive late when the page is busy), so it is used only as a
 * fallback for closes that bypass onClose.
 */
export function Dialog({ open, onClose, title, description, children, footer, closeLabel, size = 'md', variant = 'dialog', dismissOnBackdrop = true, className }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const openRef = useRef(open);
  openRef.current = open;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const shown = useRef(false);
  const baseId = useId();
  const titleId = `${baseId}-title`;
  const descriptionId = description ? `${baseId}-description` : undefined;
  const requestClose = () => onCloseRef.current();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open) {
      if (!dialog.open) {
        if (!shown.current) returnFocus.current = document.activeElement as HTMLElement | null;
        if (typeof dialog.showModal === 'function') dialog.showModal();
        else dialog.setAttribute('open', '');
        // React's autoFocus does not emit the HTML attribute that showModal() honours; a
        // [data-autofocus] control (e.g. Cancel in a destructive confirmation) takes initial focus.
        dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus();
      }
      shown.current = true;
      document.documentElement.classList.add('v12-scroll-locked');
      return;
    }
    if (dialog.open) {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    }
    if (shown.current) {
      shown.current = false;
      document.documentElement.classList.remove('v12-scroll-locked');
      const target = returnFocus.current;
      returnFocus.current = null;
      if (target?.isConnected) target.focus({ preventScroll: true });
    }
  }, [open]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    // Fallback: something closed the element directly while the prop still says open.
    const handleClose = () => { if (!dialog.open && openRef.current) onCloseRef.current(); };
    dialog.addEventListener('close', handleClose);
    return () => {
      dialog.removeEventListener('close', handleClose);
      document.documentElement.classList.remove('v12-scroll-locked');
    };
  }, []);

  return (
    <dialog
      ref={ref}
      className={cx('v12-dialog', `v12-dialog--${variant}`, `v12-dialog--${size}`, className)}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={event => {
        // Escape: keep the element open until the parent's state says otherwise.
        event.preventDefault();
        requestClose();
      }}
      onClick={event => {
        // Clicks on the ::backdrop are reported on the dialog element itself.
        if (dismissOnBackdrop && event.target === event.currentTarget) requestClose();
      }}
    >
      <div className="v12-dialog__frame">
        <header className="v12-dialog__header">
          <div className="v12-dialog__heading">
            <h2 id={titleId} className="v12-dialog__title">{title}</h2>
            {description && <p id={descriptionId} className="v12-dialog__description">{description}</p>}
          </div>
          <IconButton label={closeLabel} icon={<X />} size="sm" onClick={requestClose} />
        </header>
        {children && <div className="v12-dialog__body">{children}</div>}
        {footer && <footer className="v12-dialog__footer">{footer}</footer>}
      </div>
    </dialog>
  );
}

export function Sheet(props: Omit<DialogProps, 'variant'>) {
  return <Dialog {...props} variant="sheet" />;
}
