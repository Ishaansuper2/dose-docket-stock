import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const rawUrl = (import.meta.env["VITE_SUPABASE_URL"] ?? "").trim();
const rawPublishableKey = (import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] ?? "").trim();

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

/**
 * True only when both VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY
 * are present and look valid. Keeps Demo Mode working safely when unconfigured.
 */
export const isSupabaseConfigured: boolean = isValidHttpUrl(rawUrl) && rawPublishableKey.length > 0;

const isBrowser = typeof window !== "undefined";

/**
 * Shared Supabase client using ONLY the public publishable key.
 * Returns null if Supabase env vars are missing so the app never crashes.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawPublishableKey, {
      auth: {
        persistSession: isBrowser,
        autoRefreshToken: isBrowser,
        detectSessionInUrl: isBrowser,
        ...(isBrowser ? { storage: window.localStorage } : {}),
      },
    })
  : null;
