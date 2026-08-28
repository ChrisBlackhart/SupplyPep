# SupplyPep

Research/lab supply hardware store — **rebuilding as a self-hosted, code-owned commerce platform**
(Next.js + Supabase + Vercel), migrating off Shopify.

> Slogan: *Your trusted research partner.* (subject to the de-branding decision — docs/COMPLIANCE.md §4)

## Repository state

**Phase 0 (audit + architecture) complete. No application code yet.**

- The repo root currently contains the **live Shopify theme** ("SupplyPep Lab v2", published).
  It keeps serving production until cutover, then lives on as `legacy-theme/` (rollback target +
  design reference). Do not delete or casually edit it.
- `docs/` contains the full architecture for the rebuild.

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

## Local development

Arrives with Phase 1 (Next.js scaffold). Planned flow: `npm install` → `.env.local` from
`.env.example` → `supabase db push` + seed → `npm run dev` (mock providers make the full purchase
flow work offline). See docs/DEPLOYMENT.md §5.

Working on the legacy theme (only until cutover): it has no build step; deploy has been done via
Shopify Admin API upserts — see the note in the memory/docs before touching it.

## Non-negotiables (short list)

Money is integer cents, server-priced. Webhooks are verified + idempotent. Inventory moves only
through the ledger. Vendor SDKs stay inside `lib/<domain>/`. No card data ever. No processor is
assumed until underwriting gate G1 passes. Compliance restrictions are data, enforced at one
checkout gate.
