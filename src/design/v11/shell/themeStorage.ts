export type V11Theme = 'light' | 'dark';
export const V11_THEME_KEY = 'engineerus:ui:v11:theme';
export function parseTheme(value: string | null): V11Theme { return value === 'dark' ? 'dark' : 'light'; }
export function readTheme(storage: Pick<Storage, 'getItem'> | undefined): V11Theme {
  try { return parseTheme(storage?.getItem(V11_THEME_KEY) ?? null); } catch { return 'light'; }
}
export function writeTheme(storage: Pick<Storage, 'setItem'> | undefined, theme: V11Theme): void {
  try { storage?.setItem(V11_THEME_KEY, theme); } catch { /* In-memory selection still works in private/restricted storage. */ }
}
