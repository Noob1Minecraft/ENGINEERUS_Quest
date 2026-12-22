import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { Button } from './Button';
import { Dialog } from './Dialog';

/**
 * Confirmation for destructive or irreversible actions (V12).
 * - The safe choice ("keep") takes initial focus; Escape, the close button and the backdrop all cancel.
 * - The action runs at most once per request: the dialog closes before it starts and repeated
 *   clicks are ignored, so a double click cannot send a second request.
 * - Callers pass fully localized strings (RU/KK/EN) from their page copy.
 */
export type ConfirmRequest = {
  title: string;
  body: string;
  confirmLabel: string;
  dismissLabel: string;
  closeLabel: string;
  tone?: 'danger' | 'primary';
  icon?: React.ReactNode;
  onConfirm: () => void;
};

type Ask = (request: ConfirmRequest) => void;
const ConfirmContext = createContext<Ask | null>(null);

export function ConfirmScope({ children }: React.PropsWithChildren) {
  const [request, setRequest] = useState<ConfirmRequest | null>(null);
  const handled = useRef(false);
  const ask = useCallback<Ask>((next) => { handled.current = false; setRequest(next); }, []);
  const cancel = () => { handled.current = true; setRequest(null); };
  const confirm = () => {
    if (!request || handled.current) return;
    handled.current = true;
    const run = request.onConfirm;
    setRequest(null);
    run();
  };
  return (
    <ConfirmContext.Provider value={ask}>
      {children}
      <Dialog
        className="v12-root v12-confirm"
        open={Boolean(request)}
        onClose={cancel}
        title={request?.title ?? ''}
        description={request?.body}
        closeLabel={request?.closeLabel ?? ''}
        size="sm"
        footer={request && (
          <>
            <Button variant="secondary" data-autofocus onClick={cancel}>{request.dismissLabel}</Button>
            <Button variant={request.tone ?? 'danger'} leadingIcon={request.icon} onClick={confirm}>{request.confirmLabel}</Button>
          </>
        )}
      />
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): Ask {
  const ask = useContext(ConfirmContext);
  if (!ask) throw new Error('useConfirm() must be used inside <ConfirmScope>');
  return ask;
}
