'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createSupabaseServerClient } from '@/lib/supabase/server';

const LoginInput = z.object({
  email: z.string().email().max(320),
  password: z.string().min(8).max(200),
  next: z
    .string()
    .regex(/^\/admin(\/[\w\-/]*)?$/)
    .catch('/admin'),
});

/** Password sign-in for the admin area. Zod-validated boundary. */
export async function signInAction(prevState, formData) {
  const parsed = LoginInput.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
    next: formData.get('next') ?? '/admin',
  });
  if (!parsed.success) {
    return { error: 'Enter a valid email and a password of at least 8 characters.' };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { error: 'Supabase is not configured yet. See docs/DEPLOYMENT.md §2.' };
  }

  const { error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });
  if (error) {
    // Deliberately generic — no account-existence oracle.
    return { error: 'Sign-in failed. Check your credentials.' };
  }

  redirect(parsed.data.next);
}

export async function signOutAction() {
  const supabase = await createSupabaseServerClient();
  if (supabase) await supabase.auth.signOut();
  redirect('/admin/login');
}
