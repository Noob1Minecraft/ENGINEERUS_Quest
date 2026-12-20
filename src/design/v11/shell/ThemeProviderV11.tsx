import React, { createContext, useContext, useEffect, useMemo, useState, type PropsWithChildren } from 'react';
import { parseTheme, readTheme, writeTheme, V11_THEME_KEY, type V11Theme } from './themeStorage';
const Context = createContext<{ theme: V11Theme; toggleTheme: () => void } | null>(null);
function storage(): Storage | undefined { try { return window.localStorage; } catch { return undefined; } }
export function ThemeProviderV11({ children }: PropsWithChildren) {
  const [theme, setTheme] = useState<V11Theme>(() => readTheme(storage()));
  useEffect(() => {
    const synchronize = (event: StorageEvent) => { if (event.storageArea === storage() && (event.key === V11_THEME_KEY || event.key === null)) setTheme(parseTheme(event.newValue)); };
    window.addEventListener('storage', synchronize);
    return () => window.removeEventListener('storage', synchronize);
  }, []);
  const value = useMemo(() => ({ theme, toggleTheme: () => setTheme(current => {
    const next = current === 'light' ? 'dark' : 'light'; writeTheme(storage(), next); return next;
  }) }), [theme]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useThemeV11() { const value = useContext(Context); if (!value) throw new Error('V11 theme provider missing'); return value; }
