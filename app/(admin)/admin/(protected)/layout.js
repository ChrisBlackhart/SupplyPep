import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getCurrentAdmin } from '@/lib/auth/admin';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { signOutAction } from '../login/actions';

/**
 * Protected admin shell. Middleware already requires a session for /admin/*;
 * this layout independently re-verifies admins-table membership
 * (defense in depth — never trust the perimeter alone).
 */
export default async function AdminLayout({ children }) {
  const configured = isSupabaseConfigured();
  const admin = configured ? await getCurrentAdmin() : null;

  // Fail closed: no verified admin identity (including the unconfigured
  // foundation state) means no admin UI. /admin/login explains setup.
  if (!admin) redirect('/admin/login');

  return (
    <div style={{ minHeight: '100vh', background: 'var(--color-surface)' }}>
      <div className="header-wrapper">
        <header className="header container">
          <span aria-hidden="true" />
          <Link href="/admin" className="header__logo">
            <span className="header__logo-text">
              SupplyPep <span style={{ color: 'var(--color-gold)' }}>Admin</span>
            </span>
          </Link>
          <nav className="header__nav" aria-label="Admin navigation">
            <Link href="/admin" className="header__nav-link">
              Dashboard
            </Link>
            <span className="header__nav-link" style={{ opacity: 0.55 }} title="Phase 2">
              Products
            </span>
            <span className="header__nav-link" style={{ opacity: 0.55 }} title="Phase 2">
              Inventory
            </span>
            <span className="header__nav-link" style={{ opacity: 0.55 }} title="Phase 4+">
              Orders
            </span>
          </nav>
          <div className="header__icons">
            {admin ? (
              <form action={signOutAction}>
                <button type="submit" className="btn btn--sm btn--secondary">
                  Sign out
                </button>
              </form>
            ) : null}
          </div>
        </header>
      </div>
      <main className="section--sm section">{children}</main>
    </div>
  );
}
