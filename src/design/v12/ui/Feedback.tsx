import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, Sparkles, X } from 'lucide-react';
import { IconButton } from './Button';
import { cx } from './utils';

export type FeedbackTone = 'info' | 'success' | 'warning' | 'danger' | 'ai';

const TONE_ICON: Record<FeedbackTone, React.ComponentType<{ 'aria-hidden'?: boolean | 'true' }>> = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  danger: AlertCircle,
  ai: Sparkles,
};

export type AlertProps = {
  tone?: FeedbackTone;
  title?: React.ReactNode;
  children?: React.ReactNode;
  action?: React.ReactNode;
  onDismiss?: () => void;
  dismissLabel?: string;
  /** Announce to assistive technology when the alert appears after load. */
  live?: boolean;
  className?: string;
};

/** Inline, persistent message related to the surrounding content. */
export function Alert({ tone = 'info', title, children, action, onDismiss, dismissLabel = 'Dismiss', live = false, className }: AlertProps) {
  const Icon = TONE_ICON[tone];
  const role = live ? (tone === 'danger' ? 'alert' : 'status') : undefined;
  return (
    <div className={cx('v12-alert', `v12-alert--${tone}`, className)} role={role}>
      <span className="v12-alert__icon"><Icon aria-hidden="true" /></span>
      <div className="v12-alert__content">
        {title && <p className="v12-alert__title">{title}</p>}
        {children && <div className="v12-alert__body">{children}</div>}
        {action && <div className="v12-alert__action">{action}</div>}
      </div>
      {onDismiss && <IconButton className="v12-alert__dismiss" size="sm" label={dismissLabel} icon={<X />} onClick={onDismiss} />}
    </div>
  );
}

/* ------------------------------------------------------------------ toast */

export type ToastOptions = {
  tone?: FeedbackTone;
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void };
  /** Milliseconds; 0 keeps the toast until dismissed. */
  duration?: number;
};

type ToastRecord = ToastOptions & { id: number };
type ToastContextValue = { show: (toast: ToastOptions) => number; dismiss: (id: number) => void };

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside <ToastProvider>');
  return context;
}

/**
 * Brief, non-blocking confirmation. Rendered in a polite live region; pauses
 * while hovered or focused so it never disappears under the user.
 */
export function ToastProvider({ children, regionLabel, dismissLabel }: { children: React.ReactNode; regionLabel: string; dismissLabel: string }) {
  const [toasts, setToasts] = useState<ToastRecord[]>([]);
  const nextId = useRef(1);
  const dismiss = useCallback((id: number) => setToasts(list => list.filter(toast => toast.id !== id)), []);
  const show = useCallback((toast: ToastOptions) => {
    const id = nextId.current++;
    setToasts(list => [...list.slice(-2), { ...toast, id }]);
    return id;
  }, []);
  const value = useMemo(() => ({ show, dismiss }), [show, dismiss]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      <section className="v12-toast-region" aria-label={regionLabel}>
        <ol className="v12-toast-list" role="list" aria-live="polite" aria-relevant="additions">
          {toasts.map(toast => <ToastItem key={toast.id} toast={toast} dismiss={dismiss} dismissLabel={dismissLabel} />)}
        </ol>
      </section>
    </ToastContext.Provider>
  );
}

function ToastItem({ toast, dismiss, dismissLabel }: { toast: ToastRecord; dismiss: (id: number) => void; dismissLabel: string }) {
  const [paused, setPaused] = useState(false);
  const { id } = toast;
  const onDismiss = useCallback(() => dismiss(id), [dismiss, id]);
  const tone = toast.tone ?? 'info';
  const Icon = TONE_ICON[tone];
  const duration = toast.duration ?? 5000;
  useEffect(() => {
    if (paused || duration === 0) return;
    const timer = window.setTimeout(onDismiss, duration);
    return () => window.clearTimeout(timer);
  }, [paused, duration, onDismiss]);
  return (
    <li
      className={cx('v12-toast', `v12-toast--${tone}`)}
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <span className="v12-toast__icon"><Icon aria-hidden="true" /></span>
      <div className="v12-toast__content">
        <p className="v12-toast__title">{toast.title}</p>
        {toast.description && <p className="v12-toast__description">{toast.description}</p>}
      </div>
      {toast.action && (
        <button type="button" className="v12-toast__action" onClick={() => { toast.action?.onClick(); onDismiss(); }}>
          {toast.action.label}
        </button>
      )}
      <IconButton size="sm" label={dismissLabel} icon={<X />} onClick={onDismiss} />
    </li>
  );
}
