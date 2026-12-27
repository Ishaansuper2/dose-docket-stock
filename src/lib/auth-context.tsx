import type { Session, User } from "@supabase/supabase-js";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { isSupabaseConfigured, supabase } from "./supabase";

const MODE_STORAGE_KEY = "medman:mode";

function readDemoFlag(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(MODE_STORAGE_KEY) === "demo";
  } catch {
    return false;
  }
}

function writeDemoFlag(isDemo: boolean): void {
  if (typeof window === "undefined") return;
  try {
    if (isDemo) {
      window.localStorage.setItem(MODE_STORAGE_KEY, "demo");
    } else {
      window.localStorage.removeItem(MODE_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

function formatAuthError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("invalid login credentials")) {
    return "Incorrect email or password. Please try again.";
  }
  if (lower.includes("user already registered")) {
    return "An account with this email already exists. Try signing in instead.";
  }
  if (lower.includes("password should be at least")) {
    return "Password must be at least 6 characters long.";
  }
  if (lower.includes("email not confirmed")) {
    return "Please confirm your email address first, then sign in.";
  }
  return message;
}

function getDisplayName(user: User | null): string {
  if (!user) return "Guest";
  const rawMeta = user.user_metadata as Record<string, unknown> | undefined;
  const metaName = typeof rawMeta?.["display_name"] === "string" ? rawMeta["display_name"].trim() : "";
  if (metaName) return metaName;
  if (user.email) {
    const prefix = user.email.split("@")[0]?.trim();
    if (prefix) return prefix;
  }
  return "MedMan User";
}

type AuthContextValue = {
  /** false during SSR and first paint before client storage/session is read */
  hydrated: boolean;
  /** true while restoring an existing Supabase session on mount */
  loading: boolean;
  session: Session | null;
  user: User | null;
  demoMode: boolean;
  isSupabaseConfigured: boolean;
  /** true when the Sign In / Sign Up screen should replace the 3-tab app */
  showAuthScreen: boolean;
  displayName: string;
  enterDemoMode: () => void;
  openSignIn: () => void;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (
    email: string,
    password: string,
    displayName: string,
  ) => Promise<{ error: string | null; needsEmailConfirmation: boolean }>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [hydrated, setHydrated] = useState(false);
  const [loading, setLoading] = useState(isSupabaseConfigured);
  const [session, setSession] = useState<Session | null>(null);
  const [demoMode, setDemoMode] = useState(false);
  const [authRequested, setAuthRequested] = useState(false);

  useEffect(() => {
    setDemoMode(readDemoFlag());
    setHydrated(true);

    if (!supabase) {
      setLoading(false);
      return;
    }

    let active = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        setSession(data.session ?? null);
        if (data.session) {
          writeDemoFlag(false);
          setDemoMode(false);
          setAuthRequested(false);
        }
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setLoading(false);
      });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!active) return;
      setSession(nextSession ?? null);
      if (nextSession) {
        writeDemoFlag(false);
        setDemoMode(false);
        setAuthRequested(false);
      }
    });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  const enterDemoMode = useCallback(() => {
    writeDemoFlag(true);
    setDemoMode(true);
    setAuthRequested(false);
  }, []);

  const openSignIn = useCallback(() => {
    setAuthRequested(true);
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) {
      return { error: "Supabase is not configured yet. Add your keys to .env.local or continue in Demo Mode." };
    }
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) {
      return { error: formatAuthError(error.message) };
    }
    writeDemoFlag(false);
    setDemoMode(false);
    setAuthRequested(false);
    return { error: null };
  }, []);

  const signUp = useCallback(async (email: string, password: string, displayName: string) => {
    if (!supabase) {
      return {
        error: "Supabase is not configured yet. Add your keys to .env.local or continue in Demo Mode.",
        needsEmailConfirmation: false,
      };
    }
    const cleanName = displayName.trim();
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: {
        data: {
          display_name: cleanName,
        },
      },
    });
    if (error) {
      return { error: formatAuthError(error.message), needsEmailConfirmation: false };
    }
    if (data.session) {
      writeDemoFlag(false);
      setDemoMode(false);
      setAuthRequested(false);
      return { error: null, needsEmailConfirmation: false };
    }
    return { error: null, needsEmailConfirmation: true };
  }, []);

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut().catch(() => {
        // still clear local auth view if signOut network call fails
      });
    }
    writeDemoFlag(false);
    setSession(null);
    setDemoMode(false);
    setAuthRequested(true);
  }, []);

  const user = session?.user ?? null;

  const value = useMemo<AuthContextValue>(
    () => ({
      hydrated,
      loading,
      session,
      user,
      demoMode,
      isSupabaseConfigured,
      showAuthScreen: !user && (authRequested || !demoMode),
      displayName: getDisplayName(user),
      enterDemoMode,
      openSignIn,
      signIn,
      signUp,
      signOut,
    }),
    [hydrated, loading, session, user, demoMode, authRequested, enterDemoMode, openSignIn, signIn, signUp, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
