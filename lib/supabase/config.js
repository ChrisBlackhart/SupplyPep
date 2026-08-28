/**
 * Supabase configuration helpers.
 * The app must build and boot with NO Supabase env vars present (CI, fresh
 * clones, preview deploys before secrets exist) — every consumer checks
 * isSupabaseConfigured() and degrades gracefully instead of throwing at import.
 */

export function isSupabaseConfigured() {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

export function supabasePublicConfig() {
  return {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  };
}
