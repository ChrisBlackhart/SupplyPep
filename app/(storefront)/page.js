import { site } from '@/data/site';

/**
 * Phase 1 foundation homepage.
 * Purpose: prove the ported design system renders correctly (tokens, type,
 * buttons, cards) — NOT the real storefront home, which arrives in Phase 2
 * as a port of legacy-theme/templates/index.json.
 */
export default function HomePage() {
  return (
    <>
      <section className="hero bg-warm">
        <div className="container hero__grid">
          <div>
            <span className="eyebrow">New platform — in development</span>
            <h1 className="hero__heading">{site.tagline}</h1>
            <p className="hero__text">
              The self-hosted SupplyPep storefront is being built on this foundation. Catalog,
              curated packs, the bundle builder, and batch documentation arrive in upcoming
              phases.
            </p>
            <div className="hero__actions">
              <span className="btn btn--primary" aria-disabled="true">
                Shop Curated Packs
              </span>
              <span className="btn btn--secondary" aria-disabled="true">
                Build Your Bundle
              </span>
            </div>
          </div>
          <div className="hero__media hero__media--placeholder">
            <p className="text-soft">Design system port verified</p>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <span className="eyebrow">Foundation status</span>
            <h2>Phase 1 — application foundation</h2>
            <p>
              Design tokens, layouts, Supabase clients, provider interfaces (payment, shipping,
              tax, email — all mock adapters), migrations, and admin auth scaffolding.
            </p>
          </div>
          <div className="grid" style={{ '--cols-desktop': 3 }}>
            {[
              ['Design system', 'Ported verbatim from the production theme: 851 lines of tokens and component CSS.'],
              ['Provider boundaries', 'Payments, shipping, tax, and email run behind swappable interfaces with mock adapters.'],
              ['Server-authoritative core', 'Money as integer cents, Zod at every boundary, RLS-first database posture.'],
            ].map(([title, text]) => (
              <article key={title} className="card">
                <div className="card__body">
                  <h3 className="card__title">{title}</h3>
                  <p className="card__desc">{text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
