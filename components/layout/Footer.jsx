import { site, footerGroups } from '@/data/site';

/** Storefront footer shell (Phase 1). Newsletter + payment icons arrive later. */
export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__main" style={{ '--footer-cols': footerGroups.length }}>
          <div className="footer__brand">
            <span className="footer__logo-text">{site.name}</span>
            <p style={{ color: '#fff', fontWeight: 600 }}>{site.tagline}</p>
            <p>{site.brandDescription}</p>
          </div>
          {footerGroups.map((group) => (
            <nav key={group.heading} aria-label={group.heading}>
              <p className="footer__heading">{group.heading}</p>
              <ul className="footer__menu">
                {group.links.map((link) => (
                  <li key={link.label}>
                    {link.ready ? (
                      <a href={link.href}>{link.label}</a>
                    ) : (
                      <span style={{ opacity: 0.6 }}>{link.label}</span>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
        <div className="footer__bottom">
          <span>
            &copy; {new Date().getFullYear()} {site.name}. All rights reserved.
          </span>
        </div>
      </div>
    </footer>
  );
}
