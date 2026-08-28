'use client';

import { createBrowserClient } from '@supabase/ssr';
import { isSupabaseConfigured, supabasePublicConfig } from './config';

let browserClient = null;

/** Browser Supabase client (anon key only). Null when unconfigured. */
export function getSupabaseBrowserClient() {
  if (!isSupabaseConfigured()) return null;
  if (!browserClient) {
    const { url, anonKey } = supabasePublicConfig();
    browserClient = createBrowserClient(url, anonKey);
  }
  return browserClient;
}
