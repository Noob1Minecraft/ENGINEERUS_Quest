import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type PropsWithChildren,
} from "react";
import type {
  AuthChangeEvent,
  Session,
  Subscription,
  User,
} from "@supabase/supabase-js";
import { isSupabaseConfigured, supabase } from "../lib/supabase";
import { setApiAccessToken } from "../utils/api";

type AuthSnapshot = {
  session: Session | null;
  user: User | null;
  loading: boolean;
};

type AuthClient = {
  auth: {
    getSession: () => Promise<{ data: { session: Session | null }; error: Error | null }>;
    onAuthStateChange: (
      callback: (event: AuthChangeEvent, session: Session | null) => void,
    ) => { data: { subscription: Subscription } };
  };
};

export async function restoreAuthSession(
  client: AuthClient,
  onSnapshot: (snapshot: AuthSnapshot) => void,
): Promise<() => void> {
  let authEventReceived = false;
  const publishSnapshot = (snapshot: AuthSnapshot) => {
    setApiAccessToken(snapshot.session?.access_token ?? null);
    onSnapshot(snapshot);
  };

  const { data: listener } = client.auth.onAuthStateChange((_event, session) => {
    authEventReceived = true;
    publishSnapshot({ session, user: session?.user ?? null, loading: false });
  });

  const { data, error } = await client.auth.getSession();
  if (error) {
    setApiAccessToken(null);
    listener.subscription.unsubscribe();
    throw error;
  }

  // Do not overwrite a newer auth event that arrived while getSession resolved.
  if (!authEventReceived) {
    publishSnapshot({
      session: data.session,
      user: data.session?.user ?? null,
      loading: false,
    });
  }

  return () => listener.subscription.unsubscribe();
}

type SignUpResult = { requiresEmailConfirmation: boolean };

type SignOutClient = {
  auth: {
    signOut: () => Promise<{ error: Error | null }>;
  };
};

export async function signOutAuthSession(
  client: SignOutClient,
  onSignedOut: () => void,
): Promise<void> {
  const { error } = await client.auth.signOut();
  if (error) throw error;

  setApiAccessToken(null);
  onSignedOut();
}

/** Minimal client surface used for public registration (email/password and Google). */
export type RegistrationClient = {
  auth: {
    signUp: (credentials: {
      email: string;
      password: string;
      options: { data: { username: string; display_name: string } };
    }) => Promise<{ data: { session: Session | null }; error: Error | null }>;
    signInWithOAuth: (credentials: {
      provider: "google";
      options: { redirectTo: string };
    }) => Promise<{ error: Error | null }>;
  };
};

/**
 * Public email/password registration. The username travels as user metadata; the database trigger
 * on auth.users creates the profile from it. Returns whether Supabase requires email confirmation.
 */
export async function registerWithEmail(
  client: RegistrationClient,
  email: string,
  password: string,
  username: string,
): Promise<SignUpResult> {
  const normalizedUsername = username.trim();
  const { data, error } = await client.auth.signUp({
    email: email.trim(),
    password,
    options: {
      data: {
        username: normalizedUsername,
        display_name: normalizedUsername,
      },
    },
  });
  if (error) throw error;
  return { requiresEmailConfirmation: data.session === null };
}

/** Google OAuth sign-in. For a new Google user, Supabase creates the account (public sign-up). */
export async function continueWithGoogle(client: RegistrationClient, origin: string): Promise<void> {
  const { error } = await client.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: origin },
  });
  if (error) throw error;
}

type AuthContextValue = AuthSnapshot & {
  configured: boolean;
  signUp: (email: string, password: string, username: string) => Promise<SignUpResult>;
  signInWithPassword: (email: string, password: string) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function requireSupabase() {
  if (!supabase) {
    throw new Error("Supabase authentication is not configured.");
  }
  return supabase;
}

export function AuthProvider({ children }: PropsWithChildren) {
  const [snapshot, setSnapshot] = useState<AuthSnapshot>({
    session: null,
    user: null,
    loading: isSupabaseConfigured,
  });

  useEffect(() => {
    if (!supabase) {
      setSnapshot({ session: null, user: null, loading: false });
      return;
    }

    let active = true;
    let unsubscribe: (() => void) | undefined;

    restoreAuthSession(supabase, (nextSnapshot) => {
      if (active) setSnapshot(nextSnapshot);
    })
      .then((cleanup) => {
        if (active) unsubscribe = cleanup;
        else cleanup();
      })
      .catch(() => {
        if (active) setSnapshot({ session: null, user: null, loading: false });
      });

    return () => {
      active = false;
      unsubscribe?.();
    };
  }, []);

  const value = useMemo<AuthContextValue>(() => ({
    ...snapshot,
    configured: isSupabaseConfigured,
    async signUp(email, password, username) {
      return registerWithEmail(requireSupabase(), email, password, username);
    },
    async signInWithPassword(email, password) {
      const client = requireSupabase();
      const { error } = await client.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) throw error;
    },
    async signInWithGoogle() {
      await continueWithGoogle(requireSupabase(), window.location.origin);
    },
    async signOut() {
      const client = requireSupabase();
      await signOutAuthSession(client, () => {
        setSnapshot({ session: null, user: null, loading: false });
      });
    },
  }), [snapshot]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider.");
  return context;
}
