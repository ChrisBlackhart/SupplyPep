import { createSupabaseServerClient } from '@/lib/supabase/server';

/**
 * Admin identity helpers.
 * An admin is an authenticated Supabase user with a row in public.admins
 * (see supabase/migrations/0001_foundation.sql). Row presence is the
 * authorization source of truth; the session only proves identity.
 *
 * @typedef {{ id: string, email: string, role: string }} AdminIdentity
 */

/** @returns {Promise<AdminIdentity|null>} the current admin, or null. */
export async function getCurrentAdmin() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: adminRow } = await supabase
    .from('admins')
    .select('auth_user_id, email, role')
    .eq('auth_user_id', user.id)
    .maybeSingle();

  if (!adminRow) return null;
  return { id: user.id, email: adminRow.email, role: adminRow.role };
}
