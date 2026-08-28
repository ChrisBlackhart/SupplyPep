import { createClient } from '@supabase/supabase-js';

/**
 * Service-role Supabase client. SERVER ONLY — never import from client code.
 * Restricted to audited uses (docs/SECURITY.md §2): seeding, storage signing,
 * admin bootstrap. Normal commerce paths use the request-scoped server client
 * plus RLS, or (from Phase 4) the restricted commerce role.
 */
export function createSupabaseAdminClient() {
  if (typeof window !== 'undefined') {
    throw new Error('createSupabaseAdminClient must never run in the browser');
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;

  return createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
