# SupplyPep

Research/lab supply hardware store — **rebuilding as a self-hosted, code-owned commerce platform**
(Next.js + Supabase + Vercel), migrating off Shopify.

> Slogan: *Your trusted research partner.* (subject to the de-branding decision — docs/COMPLIANCE.md §4)

## Repository state

**Phase 1 (application foundation) complete.** The repo root is the Next.js app.

- `legacy-theme/` holds the **live Shopify theme** ("SupplyPep Lab v2", still serving production
  until cutover; tagged `shopify-production-final`). Rollback target + design reference — do not
  delete or casually edit it.
- `migration-data/shopify-cdn-assets/` preserves all 35 Shopify CDN files (they die with the store).
- `docs/` contains the full architecture; `supabase/migrations/` the SQL migrations.

## Local development

```
npm install
copy .env.example .env.local    # optional — the app boots without Supabase ("foundation mode")
npm run dev                     # http://localhost:3000  (admin: /admin, health: /api/health)
npm test                        # Vitest (provider contracts, mock adapters)
npm run lint
npm run build
```

With no Supabase env vars the storefront and health endpoint work fully; `/admin` fails closed
to the login page, which explains setup. To enable auth: create a Supabase project, fill
`.env.local`, apply `supabase/migrations/`, create an auth user, insert their id+email into
`public.admins`.

## Documentation map

| Doc | Contents |
|---|---|
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Current-state audit, stack, repo structure, decision log |
| [docs/DATABASE.md](docs/DATABASE.md) | Proposed Supabase schema (catalog, cart, orders, inventory, COA, compliance) |
| [docs/COMMERCE_FLOW.md](docs/COMMERCE_FLOW.md) | Cart/checkout state machine, inventory reservations, webhooks, refunds, BYOB |
| [docs/PROVIDERS.md](docs/PROVIDERS.md) | Payment/shipping/tax/email provider interfaces, mock-first strategy, processor landscape |
| [docs/SECURITY.md](docs/SECURITY.md) | RLS model, secrets, PCI posture, card-testing defense, backups |
| [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) | GitHub/Vercel/Supabase environments, env vars, CI, migrations |
| [docs/MIGRATION.md](docs/MIGRATION.md) | Shopify export/seed, URL continuity, DNS cutover runbook, rollback |
| [docs/LAUNCH_CHECKLIST.md](docs/LAUNCH_CHECKLIST.md) | Housekeeping, hard gates, smoke tests, first-48h monitoring, kill criteria |
| [docs/COMPLIANCE.md](docs/COMPLIANCE.md) | Product/regulatory gate, state shipping restrictions, copy rules |
| [CLAUDE.md](CLAUDE.md) | Conventions for AI coding sessions |

## Non-negotiables (short list)

Money is integer cents, server-priced. Webhooks are verified + idempotent. Inventory moves only
through the ledger. Vendor SDKs stay inside `lib/<domain>/`. No card data ever. No processor is
assumed until underwriting gate G1 passes. Compliance restrictions are data, enforced at one
checkout gate.
