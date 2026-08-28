# SupplyPep — Architecture

Status: **Phase 1 complete — application foundation deployed.** Phase 2 (catalog + inventory) is next.
Dates: Phase 0 (audit + architecture) 2026-08-27 · Phase 1 (foundation) 2026-08-28.

## 1. What SupplyPep is

A small Michigan (Escanaba) DTC store selling **research/lab supply hardware**: reusable and
disposable injector pens, sterile 3 mL cartridges, filling syringes, vent needles, pen needles,
alcohol prep pads, accessories, and curated packs that bundle them. **No peptides, drugs, or
consumable substances are sold — ever.** That line is a compliance boundary, not marketing.

Distinctive features that must survive the rebuild:

1. **Curated packs** — ordinary products flagged as packs, with contents/spec/comparison data.
2. **Build-Your-Own-Bundle (BYOB)** — 3-step builder; three *real* variants enter the cart
   grouped by a generated bundle id; 15% discount when complete; inventory stays on real variants.
3. **COA / batch documentation** — per-batch records (batch number, facility, date, status,
   summary, PDF) linked to products, with QR-stable public URLs.
4. Clean Modern Lab design system (see §6) — ported, not redesigned.

## 2. Current state (audited 2026-08 — live Shopify store + local theme repo)

- **Shopify Basic**, shop `zjm0ej-ii.myshopify.com`, domains `supplypep.com` + `www` (registrar TBD).
- The local repo is the **published live theme** ("SupplyPep Lab v2 — Development", role MAIN):
  5,589 lines — 30 sections, 8 snippets, 27 templates, `base.css` (851 lines), `global.js` (346),
  `byob.js` (234). No build step, no dependencies.
- Catalog: **13 products** (6 active / 6 draft / 1 archived), 13 variants — **all SKUs null, all
  weights 0, all inventory 0**. 24 collections (11 rule-based, 13 manual). 6 pages, 2 empty blogs,
  8 menus, 13 metafield definitions, 5 metaobject definitions (1 custom: `coa_batch`, containing
  exactly 1 clearly-labeled TEST record). 38 CDN files (~48.5 MB). 2 customers (both disabled),
  **1 order (#1001, $60, PAID via gateway `manual`, UNFULFILLED)** — i.e. no real payment has ever
  been processed. Only a Privacy policy exists.
- Active discounts: `100off` (100% off "Home page" collection — a leftover test; the collection is
  empty so it is currently harmless, but it must be deleted) and "Build Your Own Bundle — 15% off"
  (3+ items from `bundle-eligible`).
- **Consequence:** this is a *seeded greenfield build*, not a migration. There is no order history,
  no customer base, and no live payment relationship to preserve. See docs/MIGRATION.md for the
  short list of things that do move.

## 3. Governing principle

> SupplyPep owns commerce. Vendors provide services. No vendor owns SupplyPep.

Concretely: catalog, cart, checkout orchestration, orders, inventory, customers, and content live
in **our Postgres schema and our code**. Payments, shipping labels, tax rates beyond Michigan, and
email delivery are **replaceable adapters** behind interfaces in `lib/` (docs/PROVIDERS.md).
Shopify has zero operational role after cutover (docs/MIGRATION.md).

## 4. Stack (decided)

| Layer | Choice | Notes |
|---|---|---|
| App | **Next.js (current stable at Phase 1 start), App Router** | Verify version when scaffolding; do not assume from docs. Server Actions + route handlers for all privileged work. |
| Language | **Plain JavaScript** | Per spec. Mitigation for money/inventory code: JSDoc `@typedef`s + **Zod validation at every boundary** (request input, webhook payloads, provider responses). |
| Styling | **Global CSS design tokens + CSS Modules** | `styles/base.css` is a near-verbatim port of the theme's 851-line design system. Matches owner's existing conventions (Delta Dems). No Tailwind. |
| Data | **Supabase Postgres** | SQL migrations checked into `supabase/migrations/`. Money = integer cents. |
| Auth | **Supabase Auth** | Admin login at launch. Customer accounts deferred (guest checkout V1). |
| Files | **Supabase Storage** | `product-images` (public), `coa-documents` (private, signed-URL proxy). |
| Hosting | **Vercel** (Pro — Hobby prohibits commercial use) + GitHub | Preview deploys per PR; production from `main`. |
| Payments | **Provider interface + mock first.** No processor assumed. | See docs/PROVIDERS.md and the underwriting gate in docs/LAUNCH_CHECKLIST.md. |
| Tax | Provider interface; **V1 implementation = internal table (Michigan 6%)** | TaxJar/Avalara/Stripe-Tax adapter only when a second nexus state approaches. |
| Shipping | Provider interface; **V1 = flat rates from config + manual labels** | EasyPost/Shippo adapter in Phase 6. |
| Email | Provider interface; Resend is the likely adapter (Phase 7) | Domain warm-up is a launch gate. |

## 5. Repository structure (target — Phase 1 scaffolds this)

The Shopify theme currently at the repo root moves to `legacy-theme/` (tagged, never deleted —
it is the rollback target and the design/DOM reference).

```
app/                       # Next.js App Router
  (storefront)/            # /, /products/[slug], /collections/[handle], /cart, /checkout,
                           # /batch/[batchNumber], /pages/*, /learn, /search
  (admin)/admin/           # dashboard, orders, products, inventory, batches, settings
  api/                     # route handlers: webhooks, revalidate, health
components/
  ui/  sections/  layout/  commerce/  forms/  admin/
lib/
  supabase/  payments/  shipping/  tax/  email/
  inventory/  orders/  cart/  pricing/  coa/  compliance/
data/                      # static config: nav, flat shipping rates, MI tax rate, bundle steps seed
styles/                    # base.css (ported tokens + component vocabulary)
content/                   # MDX: policies, About, FAQ, blog posts (git = audit trail)
public/
supabase/migrations/
docs/
legacy-theme/              # the entire current Shopify theme, frozen
scripts/                   # shopify-export.mjs, asset-download.mjs, seed.mjs, redirect-verify.mjs
```

Rule: components never import a vendor SDK. `lib/<domain>/index.js` is the only import path for
provider-touched functionality; provider files live beside it (`provider.js` contract, `mock.js`,
`<vendor>.js`). CI greps for vendor imports outside `lib/` and fails the build.

## 6. Design system port (preserve, don't redesign)

- `assets/base.css` → `styles/base.css` near-verbatim. Design tokens are already CSS custom
  properties (`--color-navy #061B3A`, `--color-gold #C9942E`, warm white, 1600 px page width,
  Poppins/Assistant). Freeze the two Liquid `color_mix` values as literals (Liquid mixes sRGB;
  CSS `color-mix()` defaults to oklab — do not "port" the function, port the computed colors).
- Each Liquid section maps to a React section component with the **same DOM class vocabulary**
  (`.card`, `.btn--primary`, `.byob-tile`, `.batch-panel`, …) so base.css applies unchanged.
- `assets/byob.js` (234 lines) ports 1:1 as a React reducer; step count becomes data.
- Copy in `templates/*.json` is reused as-is, **subject to the de-branding decision** (docs/COMPLIANCE.md).
- Fonts: Poppins/Assistant via `next/font` (self-hosted, preloaded).
- What is knowingly lost: the Shopify theme editor. Layout changes become code changes. Mitigation:
  homepage section order/copy kept as data (`data/` + DB `site_copy` later if editing frequency
  demands it), not hardcoded in JSX.

## 7. Architectural decisions (log)

| # | Decision | Why |
|---|---|---|
| AD-1 | Full custom build (not Medusa/Saleor/Woo/headless-Shopify) | 13–40 SKUs is the smallest commerce problem there is; BYOB + COA fight every platform's data model and are natural in SQL; owner's stated goal is code/data ownership. Judged against alternatives by two adversarial reviews; honest caveat recorded in AD-10. |
| AD-2 | Payment-provider-agnostic core, mock adapter first | No processor has ever underwritten this catalog (order #1001 was `manual`). Approval is a business dependency; the app cannot depend on its outcome. |
| AD-3 | Hosted/tokenized payment fields only; never touch PANs | Keeps PCI at SAQ A. No card data ever transits or rests in SupplyPep systems. |
| AD-4 | Money = integer minor units; order rows snapshot name/price/tax at purchase | Historical accuracy; no float arithmetic. |
| AD-5 | Server-authoritative pricing | Browser sends `sku + quantity` only. Totals, discounts, tax, shipping recomputed server-side from DB on every mutation and again at payment creation. |
| AD-6 | Inventory = levels + append-only movement ledger + expiring reservations | Auditability + oversell prevention (docs/COMMERCE_FLOW.md §4). |
| AD-7 | Webhooks verified + idempotent via unique `event_id` insert | A retried webhook must be a no-op. The webhook, never the redirect page, is proof of payment. |
| AD-8 | Compliance is data, not scattered ifs | `product_restrictions` (blocked/allowed jurisdictions, checkout_disabled) enforced centrally at destination-validation. Needle/syringe SKUs have real state-law constraints (docs/COMPLIANCE.md). |
| AD-9 | Tax/shipping V1 = internal config behind the provider interface | Michigan is single-rate (6%, no local jurisdictions — verify with MI Treasury before launch); one nexus state. A vendor integration at launch is cost + surface area for zero correctness gain. |
| AD-10 | Economics recorded honestly | Shopify Basic + Shopify Payments (2.9%+30¢) ≈ Stripe (2.9%+30¢); self-hosting saves ~$39/mo and costs more than that to run (~$50–75/mo) plus the build. This project is a **control and ownership** decision, deliberately made at the cheapest possible moment (pre-launch, zero data gravity). Approved on that basis. |
| AD-11 | Shopify stays live and paid until cutover + 30 days; Pause-and-Build months 4–6; fallback expires month 6 | Rollback = 2 DNS records while hot. Pause-and-Build cannot take payments — it is an archive, not a fallback. |
| AD-12 | Guest checkout only in V1 | 2 disabled customers exist; accounts add auth surface with no revenue. Schema keeps `customers` linkable to `auth.users` later. |
| AD-13 | Collections keep the name/URLs `collections` (spec said "categories") | URL continuity (`/collections/:handle`), BYOB steps reference collections, redirect map stays trivial. |
| AD-14 | Canonical repo = `ChrisBlackhart/SupplyPep`; local theme repo's history pushed into it | Decision rule applied 2026-08-28: the GitHub repo was verified empty (size 0, zero branches, created 2026-07-15) and the Vercel `supply-pep` project (team `mipathfinder`) had NO Git connection and zero deployments — no separate Next.js implementation exists anywhere. One codebase, one history. |
| AD-15 | Phase 1 built with mock adapters for all four provider domains; adapter selection throws on unknown keys | Real processor blocked on gate G1 (underwriting); tax/shipping/email real adapters land in their phases. A misconfigured `*_PROVIDER` env fails loudly at first use, never silently falls back. |
| AD-16 | Admin gate fails closed | No verified admin identity — including the Supabase-unconfigured foundation state — redirects to /admin/login. Middleware is the perimeter; the protected layout independently re-verifies `admins` membership. |

## 8. What we are NOT building (V1)

Per spec §22: no subscriptions, reviews, wishlists, loyalty, multi-currency/language, live chat,
recommendation ML (the "You may also need" widget becomes a curated `related_products` table —
Shopify's ML endpoint has no replacement and no behavioral data behind it), no microservices,
no card handling. Also deliberately deferred: customer accounts, promo-code UI beyond the bundle
rule, live carrier rates at checkout, blog editor UI (MDX first).

## 9. Cross-references

- Schema: docs/DATABASE.md
- Order/checkout/inventory flows: docs/COMMERCE_FLOW.md
- Provider interfaces + candidates: docs/PROVIDERS.md
- Security/RLS/PCI: docs/SECURITY.md
- Environments/deploys: docs/DEPLOYMENT.md
- Shopify exit + DNS runbook: docs/MIGRATION.md
- Gates, smoke tests, first-48h: docs/LAUNCH_CHECKLIST.md
- Regulatory/product gate: docs/COMPLIANCE.md
