import { assessHostConfig, describeProblems } from './deploymentEnvironment';

// Evaluated once, before the Supabase client or API helper are created. When the page is served from
// a production or preview host but its build points at the other environment's services, the app
// fails closed: no Supabase client, no API requests, and a configuration notice instead of the UI.
function evaluate(): string | null {
  if (typeof window === 'undefined' || !window.location) return null;
  const { problems } = assessHostConfig(window.location.hostname, {
    apiUrl: import.meta.env?.VITE_API_URL,
    supabaseUrl: import.meta.env?.VITE_SUPABASE_URL,
  });
  return problems.length ? describeProblems(problems) : null;
}

export const deploymentConfigError: string | null = evaluate();
