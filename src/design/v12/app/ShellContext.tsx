import React, { createContext, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { parseTheme, type V12Theme } from '../ui';

export const V12_THEME_KEY = 'engineerus:ui:v12:theme';

function storage(): Storage | undefined {
  try { return window.localStorage; } catch { return undefined; }
}

export function readStoredTheme(store: Pick<Storage, 'getItem'> | undefined = storage()): V12Theme {
  try { return parseTheme(store?.getItem(V12_THEME_KEY)); } catch { return 'light'; }
}

type ShellState = {
  theme: V12Theme;
  toggleTheme: () => void;
  /** Command menu is owned by the shell; any trigger may open it. */
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  /** Existing admin permission, reported by the sidebar (the only slot App gives it to). */
  showAdmin: boolean;
  setShowAdmin: (value: boolean) => void;
};

const Context = createContext<ShellState | null>(null);

/**
 * V12 shell state: theme preference (its own storage key, never read by the
 * legacy app) and the command menu. Theme changes never remount App.
 */
export function ShellProvider({ children, initialTheme }: PropsWithChildren<{ initialTheme?: V12Theme }>) {
  const [theme, setTheme] = useState<V12Theme>(() => initialTheme ?? readStoredTheme());
  const [commandOpen, setCommandOpen] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);

  useEffect(() => {
    const sync = (event: StorageEvent) => {
      if (event.key === V12_THEME_KEY || event.key === null) setTheme(readStoredTheme());
    };
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  const value = useMemo<ShellState>(() => ({
    theme,
    toggleTheme: () => setTheme(current => {
      const next = current === 'light' ? 'dark' : 'light';
      try { storage()?.setItem(V12_THEME_KEY, next); } catch { /* in-memory selection still applies */ }
      return next;
    }),
    commandOpen,
    setCommandOpen,
    showAdmin,
    setShowAdmin,
  }), [theme, commandOpen, showAdmin]);

  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export function useShell(): ShellState {
  const value = useContext(Context);
  if (!value) throw new Error('V12 ShellProvider missing');
  return value;
}
