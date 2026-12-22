/**
 * Production-safe switch between the legacy UI and the V12 redesign.
 *
 * Build-time rollout (`VITE_UI_MODE`, set per Vercel environment):
 *   - `legacy` (default; also any missing or unknown value): everyone gets the legacy UI and the
 *     V12 code is never downloaded. `?ui=` overrides are ignored: this is the kill switch.
 *   - `optin`: legacy by default; a user can opt in with `?ui=v12` (remembered on the device) and
 *     return with `?ui=legacy`. Use for internal / beta testing on production.
 *   - `v12`: V12 by default; a user can still fall back with `?ui=legacy` (remembered).
 *
 * Both UIs render the same App state, data loading, auth and API calls, so switching never migrates
 * or loses data. Rollback = set `VITE_UI_MODE=legacy` and redeploy (or Vercel Instant Rollback).
 */
export type UiMode = 'legacy' | 'v12';
export type UiRollout = 'legacy' | 'optin' | 'v12';

export const UI_PREFERENCE_KEY = 'eq-ui';

export function resolveUiRollout(raw: unknown): UiRollout {
  const value = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  return value === 'v12' || value === 'optin' ? value : 'legacy';
}

type PreferenceStore = Pick<Storage, 'getItem' | 'setItem'>;

function readPreference(store: PreferenceStore | undefined): UiMode | null {
  try {
    const value = store?.getItem(UI_PREFERENCE_KEY);
    return value === 'v12' || value === 'legacy' ? value : null;
  } catch {
    return null;
  }
}

export function resolveUiMode(rollout: UiRollout, search: string, store?: PreferenceStore): UiMode {
  if (rollout === 'legacy') return 'legacy';

  const requested = new URLSearchParams(search).get('ui');
  if (requested === 'v12' || requested === 'legacy') {
    try { store?.setItem(UI_PREFERENCE_KEY, requested); } catch { /* storage unavailable: per-visit only */ }
    return requested;
  }

  return readPreference(store) ?? (rollout === 'v12' ? 'v12' : 'legacy');
}

export function browserPreferenceStore(): PreferenceStore | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}
