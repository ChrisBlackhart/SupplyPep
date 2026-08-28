import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';
import { isSupabaseConfigured, supabasePublicConfig } from './config';

/**
 * Server-side Supabase client bound to the request's auth cookies.
 * Use in Server Components, Server Actions, and route handlers.
 * Returns null when Supabase is not configured (foundation mode).
 */
export async function createSupabaseServerClient() {
  if (!isSupabaseConfigured()) return null;
  const cookieStore = await cookies();
  const { url, anonKey } = supabasePublicConfig();

  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          );
        } catch {
          // Called from a Server Component where cookies are read-only —
          // middleware handles session refresh in that case.
        }
      },
    },
  });
}
