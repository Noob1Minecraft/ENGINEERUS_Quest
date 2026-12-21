import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { deploymentConfigError } from "../config/deploymentGuard";

const supabaseUrl = import.meta.env?.VITE_SUPABASE_URL?.trim();
const supabasePublishableKey = import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

// A build pointing at the wrong environment for this host never gets a client (fail closed).
export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey) && !deploymentConfigError;

// The client stays disabled until both browser-safe values are supplied by the
// deployment environment. No project URL or credential is hardcoded here.
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabasePublishableKey!, {
      auth: {
        autoRefreshToken: true,
        detectSessionInUrl: true,
        persistSession: true,
      },
    })
  : null;
