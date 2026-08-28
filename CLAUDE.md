# CLAUDE.md — SupplyPep

Project: rebuild SupplyPep as a self-hosted, code-owned e-commerce app (Next.js + Supabase +
Vercel), migrating off Shopify. **Read `docs/ARCHITECTURE.md` first**; it links everything else.

## Current phase

**Phase 1 (application foundation) is COMPLETE.** The repo root is the Next.js app
(Next 16 App Router, plain JS). The LIVE Shopify theme now lives in `legacy-theme/`
(tag `shopify-production-final`) — never delete it; it is still serving production on Shopify
until cutover, and it is the design/DOM reference for the React port. Canonical remote:
`ChrisBlackhart/SupplyPep` (AD-14); Vercel project `supply-pep` (team `mipathfinder`).
Repo pushed to `ChrisBlackhart/SupplyPep`; Vercel `supply-pep` deploys `main` successfully
(`vercel.json` pins the nextjs framework preset).

**Phase 2 (catalog + inventory) is BLOCKED on an external dependency** — see
docs/LAUNCH_CHECKLIST.md H6: the `SupplyPep` Supabase project is paused and cannot be resumed
until a Free-plan project slot is freed or the org upgrades to Pro. Do NOT build
database-dependent Phase 2 features against mocks or an imagined backend; wait for a real dev
database, then apply `supabase/migrations/` and verify RLS against it.
Dev: `npm run dev` · `npm test` · `npm run lint` · `npm run build`. Without Supabase env vars the
app runs in "foundation mode" (storefront + health work; /admin fails closed).

Phases (docs/ARCHITECTURE + the build spec): 0 audit ✅ · 1 foundation · 2 catalog+inventory ·
3 cart · 4 checkout core (mock provider) · 5 payment provider (ONLY after underwriting gate G1) ·
6 fulfillment · 7 email · 8 admin polish · 9 Shopify data migration · 10 hardening · 11 cutover.
Work phases in order; each phase ends verified (lint/tests/build run, UI checked in a browser),
documented, committed.

## Hard rules

- **Plain JavaScript. No TypeScript.** Use JSDoc typedefs + Zod validation at every boundary
  (Server Action inputs, webhooks, provider responses) instead.
- **CSS Modules + global tokens.** `styles/base.css` is the ported design system (navy #061B3A,
  gold #C9942E, Poppins/Assistant, 1600px). Keep the existing class vocabulary; do NOT redesign,
  do NOT introduce Tailwind.
- **Money is integer cents. Server-authoritative pricing.** Browser sends sku+qty only. One pure
  pricing function (`lib/pricing`) serves cart display, BYOB estimate, and order creation.
- **Vendor SDKs only inside `lib/<domain>/`** (payments/shipping/tax/email). Everything else
  imports the domain `index.js`. Mock adapters first; the payment processor is NOT decided —
  never assume Stripe.
- **No card data ever** touches SupplyPep code or storage. Hosted/tokenized fields only.
- **Webhooks: verify signature, then idempotency-insert into `payment_webhook_events` before
  acting.** The webhook, not the redirect page, is proof of payment.
- **Inventory changes only through the movements ledger** (docs/COMMERCE_FLOW.md §4); multi-line
  reservations lock rows sorted by variant_id.
- **Order rows snapshot** name/price/tax/discount at purchase; never recompute history.
- **RLS default-deny**; anon reads published catalog only; server uses the restricted
  `commerce_rw` role, not blanket service_role (docs/SECURITY.md).
- **Compliance is data**: destination restrictions live in `product_restrictions`, enforced at
  one checkout gate. Never scatter state checks. Never add copy that names drugs/peptides/dosing
  (docs/COMPLIANCE.md §3 — the "never say" list).
- Secrets only in env vars; `.env.example` documents them; never fabricate provider config or
  claim an integration works without exercising it.

## Conventions

- Migrations: timestamped SQL in `supabase/migrations/`, forward-only.
- Commits: conventional-ish (`feat:`, `fix:`, `docs:`, `chore:`), end with the Claude co-author
  trailer used in git history.
- Tests: Vitest for lib/ money+inventory+state-machine logic; Playwright for the purchase flow.
  Money paths do not merge without tests.
- Update the relevant `docs/*.md` when an architectural decision changes; log decisions in
  ARCHITECTURE §7.
- The user's other projects (see Delta Dems) use React + CSS Modules + data modules — match that
  feel: simple, readable, no cleverness.

## Shopify (until cutover)

The MCP-connected Shopify store is LIVE production. Safe: reads, and the housekeeping items in
docs/LAUNCH_CHECKLIST.md §1. Do not modify live theme/products/discounts beyond those without
being asked. Shopify stays alive per docs/MIGRATION.md §5.
