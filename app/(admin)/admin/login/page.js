import { LoginForm } from './LoginForm';
import { isSupabaseConfigured } from '@/lib/supabase/config';

export const metadata = { title: 'Admin login' };

export default async function AdminLoginPage({ searchParams }) {
  const params = await searchParams;
  const configured = isSupabaseConfigured();

  return (
    <div className="password-page bg-warm">
      <div className="password-page__inner">
        <span className="header__logo-text" style={{ fontSize: '2.8rem' }}>
          SupplyPep
        </span>
        <span className="eyebrow" style={{ marginTop: '2rem' }}>
          Admin
        </span>
        <h1 className="h2">Sign in</h1>
        {configured ? (
          <LoginForm next={params?.next ?? '/admin'} />
        ) : (
          <p className="text-soft">
            Supabase is not configured in this environment. Copy <code>.env.example</code> to{' '}
            <code>.env.local</code> and fill in the Supabase keys, then restart.
          </p>
        )}
      </div>
    </div>
  );
}
