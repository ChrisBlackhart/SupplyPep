import Link from 'next/link';
import { site, mainNav } from '@/data/site';

/**
 * Storefront header shell (Phase 1).
 * Reuses the ported base.css class vocabulary (.header, .header__nav-link, …)
 * so the React port stays pixel-close to the legacy theme. Search, account,
 * cart, and the mobile drawer arrive with their phases (2–4).
 */
export default function Header() {
  return (
    <div className="header-wrapper is-sticky">
      <header className="header container">
        <span aria-hidden="true" />
        <Link href="/" className="header__logo">
          <span className="header__logo-text">{site.name}</span>
        </Link>
        <nav className="header__nav" aria-label="Main navigation">
          {mainNav.map((item) =>
            item.ready ? (
              <Link key={item.label} href={item.href} className="header__nav-link">
                {item.label}
              </Link>
            ) : (
              <span
                key={item.label}
                className="header__nav-link"
                style={{ opacity: 0.55, cursor: 'default' }}
                title="Available soon"
              >
                {item.label}
              </span>
            )
          )}
        </nav>
        <div className="header__icons" />
      </header>
    </div>
  );
}
