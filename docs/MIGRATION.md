# SupplyPep — Shopify Migration Plan (Phase 0)

**Reality check from the audit: this is a seeded rebuild, not a migration.** The store is
pre-launch: 1 order (gateway `manual`), 2 disabled customers, 0 inventory, 0 real COA records,
0 blog articles. Most of a classic Shopify-exit playbook is skippable. Shopify remains the
production system until cutover (spec §19) and stays alive after it (rollback insurance).

## 1. What moves, what doesn't

| Asset | Action |
|---|---|
| 13 products + variants + metafields | Export → seed script → Postgres. Keep every handle/slug byte-identical. |
| 24 collections (11 rule-based) | Recreate the ~10 meaningful ones (4 category + curated-packs + bundle-eligible + BYOB steps); drop asset-pack demo collections deliberately. |
| 38 CDN files (~48.5 MB) | **Download NOW (housekeeping H2)** — cdn.shopify.com URLs die with the store; re-upload to Supabase Storage during seeding. |
| `coa_batch` metaobject definition | Schema already redesigned (`coa_batches`). The single TEST record is deleted, not migrated. |
| 6 pages + policies | Copy into `content/` MDX (subject to de-branding pass). Only Privacy exists; Refund/ToS/Shipping must be *written* (blocker G6). |
| 8 menus | Seed `menus` rows from current structure. |
| Discounts | Recreate the 15% bundle rule as a `discounts` row. **Delete `100off` today (H1).** |
| Order #1001 | Do not migrate. Fulfill or cancel it inside Shopify before decommission (H3). |
| Customers (2, disabled) | Skip entirely. Guest checkout V1; no password hashes exist to migrate anyway. |
| Order history / gift cards / Shop Pay tokens / app data | Nothing to migrate (verify gift cards ≈ 0 in admin — API scope was denied; H4). |
| Theme | Already in git. Moves to `legacy-theme/`; stays the DOM/design reference and rollback target. |

## 2. Export mechanics

- Use **Admin GraphQL `bulkOperationRunQuery`** (REST is legacy). One script,
  `scripts/shopify-export.mjs`: products (variants, metafields, media URLs), collections (+rules),
  pages, menus, metaobjects → JSONL into `migration-data/` (gitignored).
  Gotcha: bulk operations reject doubly-nested connections — query metaobjects in a separate run.
- `scripts/asset-download.mjs`: walk exported media URLs + Files, download all 38 originals,
  checksum, store locally + R2/Storage. Run it **immediately**, not at cutover.
- `scripts/seed.mjs`: idempotent upsert into Postgres keyed on `legacy_shopify_gid`. Re-runnable
  as data changes in Shopify during the build; final delta run at cutover.
- Data-hygiene work the seed cannot invent (launch gate G7): real SKUs, real `weight_grams`,
  dimensions, prices for the 6 draft $0.00 products, photography (9 of 13 products have no image).

## 3. URL continuity

Slugs are preserved, so most "redirects" are same-URL reimplementations:

| Shopify URL | New route | Mechanism |
|---|---|---|
| `/products/:handle` | same | native route |
| `/collections/:handle` | same | native route |
| `/collections/:handle/products/:handle` | `/products/:handle` | 301 |
| `/pages/:handle` | same (contact, about, faq…) | native route |
| `/pages/build-a-bundle` | same | native route (builder) |
| `/pages/batch-coa-lookup?batch=ID` | `/batch/ID` | **301 — printed QR codes depend on it** |
| `/blogs/learn/:handle` | `/learn/:handle` | 301 |
| `/search?q=` | same | native route |
| `/cart` | same | native route |
| `/account`, `/policies/*` | `/pages/*` equivalents / native | 301 map |
| `/cdn/shop/*` image hotlinks | n/a | assets re-hosted; no inbound links exist pre-launch |

`scripts/redirect-verify.mjs` crawls the full old-URL list post-cutover: every entry must return
301 → 200. A 301 to a 404 is worse than no redirect. Sitemap + canonical + JSON-LD regenerate
from the DB (`generateMetadata`); submit sitemap in Search Console at cutover.

## 4. DNS / domain cutover (near the END — spec §19)

Pre-req (G4, do early): determine where `supplypep.com` is registered. If Shopify-managed,
unlock + obtain the EPP code and transfer to an external registrar (7-day process; 60-day
post-transfer locks can add delay — this is why it's checked in Phase 0, not Phase 11).

- **T-4 weeks:** move authoritative DNS to Cloudflare (free), recreating current records verbatim
  (still pointing at Shopify). Proves DNS control; enables fast TTLs; site unchanged.
  Add both hostnames to the Vercel project (TXT verification) so SSL is pre-issued.
  CAA: none, or permit both letsencrypt.org and Shopify's CA (a single-issuer CAA silently
  breaks one side's cert renewal and kills the rollback).
- **T-48 h:** drop TTLs on apex A + www CNAME to 300 s; verify with `dig`.
- **T-0 (weekday morning, 4-hour window):** password-protect the Shopify storefront (do NOT
  unpublish the theme or downgrade the plan). Flip two records: apex A → the IP shown on the
  Vercel Domains card (read it, don't assume), www CNAME → Vercel. Verify from 4 resolvers +
  mobile. Run redirect-verify. Run the live smoke tests (LAUNCH_CHECKLIST §4). Only then submit
  the sitemap. `zjm0ej-ii.myshopify.com` keeps working throughout as the emergency storefront.
- Cloudflare proxy (orange-cloud) on the apex is how the WAF fronts checkout; Vercel discourages
  double-CDN — decide at Phase 10 with current Vercel guidance (grey-cloud + Vercel WAF is the
  fallback posture).

## 5. Rollback plan

Triggers (no deliberation): checkout broken >60 min; any wrong-amount charge; oversell;
processor suspension; sustained outage.

1. Kill switch: close checkout on the new site (env flag) — stop money moving.
2. Cloudflare: apex A → `23.227.38.65`, www CNAME → `shops.myshopify.com` (300 s TTL ⇒ minutes).
3. Shopify admin: remove storefront password; confirm domain connected; theme is still MAIN.
4. Reconcile any orders taken on the new stack into Shopify by hand (13 SKUs — minutes each).

**Fallback budget:** months 1–3 post-launch, Shopify Basic stays paid ($39/mo) with checkout
functional behind password = hot rollback. Months 4–6: Pause-and-Build $9/mo — data + admin
survive but **checkout is disabled**; rollback becomes plan-upgrade + DNS (~2 h). Month 6:
decision point — cancel Shopify (final `bulkOperation` export + verify nightly backups first)
or keep paying. Calendar this on launch day. Total insurance ≈ $144.

## 6. Post-cutover Shopify teardown checklist

Only after 30 clean days: final export archived; assets verified in Storage; `100off` gone with
the account; billing profile removed; domain fully external; Search Console shows redirects
holding; then cancel. Keep the myshopify subdomain name noted in case support is ever needed.
