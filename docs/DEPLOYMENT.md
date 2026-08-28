# SupplyPep — Deployment & Environments

## 1. Topology (actual, as of Phase 1)

- **GitHub `ChrisBlackhart/SupplyPep`** (canonical, AD-14) → **Vercel project `supply-pep`**
  (team `mipathfinder`): production from `main`, preview deployment per PR/branch.
  Connection verified 2026-08-28 (it had been linked since Jul 15 to the then-empty repo).
- `vercel.json` pins `"framework": "nextjs"`. The project was created against an empty repo so
  Vercel detected no framework and the first deployment failed looking for a static `public/`
  output dir. Keep this pinned in code rather than relying on the dashboard preset.
- Deployments are behind **Vercel Deployment Protection (SSO)** — `*.vercel.app` URLs 302 to
  `vercel.com/sso-api` for anyone not signed in to the team. Expected for now; must be disabled
  (or bypassed for the production domain) before public launch.
- ⚠️ The Vercel team is currently on **Hobby**, which prohibits commercial use. Fine for
  foundation previews; **upgrade to Pro before checkout goes live** (launch checklist).
- The public site (`supplypep.com`) still points at Shopify and is untouched until Phase 11
  cutover. Vercel serves only `*.vercel.app` URLs until then.

## 1a. Supabase projects (status 2026-08-28)

Org **Pathfinder** (Supabase **Free**) contains three projects: `kelli`, `MIPathfinder`, and
**`SupplyPep`** (`dmlqmchxwcdbzzovpkpo`, AWS `us-west-2`) — the intended development database.

**`SupplyPep` is PAUSED and cannot currently be resumed.** Supabase Free allows 2 active projects
per owner; the other two occupy both slots. Resuming returns:
*"ChrisBlackhart (Limit: 2 free projects) … will need to either delete, pause, or upgrade one or
more of these projects before you're able to resume this project."*
Data and storage objects are safe and resumable until **09 Sep 2027**.

This is a **hard blocker for Phase 2** (see docs/LAUNCH_CHECKLIST.md §1 H6). It also previews a
known Phase 0 finding: Free-tier projects auto-pause after ~7 days idle, which is unacceptable for
a storefront — Supabase Pro is required before launch regardless.
- **Supabase**: two projects — `supplypep-dev` (shared by local + previews) and
  `supplypep-prod`. Never point previews at prod.
- Optional at hardening: separate Vercel project for `/admin` on its own subdomain (blast-radius
  isolation) — decide at Phase 10; not required for V1.
- Cloudflare: authoritative DNS (from T-4 weeks pre-cutover), WAF/rate limiting posture per
  docs/SECURITY.md §5 and MIGRATION.md §4.

## 2. Environment variables (`.env.example` is the source of truth)

```
# public (browser-safe)
NEXT_PUBLIC_SITE_URL=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
# server-only
SUPABASE_SERVICE_ROLE_KEY=          # audited uses only (see SECURITY §2)
DATABASE_URL_COMMERCE_RW=           # restricted commerce role
CART_COOKIE_SECRET=
PAYMENT_PROVIDER=mock               # mock | <vendor> (Phase 5)
PAYMENT_SECRET_KEY=                 # empty until a provider exists
PAYMENT_WEBHOOK_SECRET=
SHIPPING_PROVIDER=flat
TAX_PROVIDER=internal
EMAIL_PROVIDER=mock                 # resend at Phase 7
EMAIL_API_KEY=
CHECKOUT_ENABLED=true               # kill switch
```
Rules: secrets only in Vercel env settings (scoped per environment); rotating a secret is a
redeploy, not a code change; no secret ever committed, logged, or stored in the DB.

## 3. Database migrations

- Supabase CLI; SQL files in `supabase/migrations/` (timestamped, forward-only; a bad migration
  is fixed by a new migration, not by editing history).
- Local: `supabase start` (Docker) or the dev project; `supabase db push` for dev,
  `supabase db push --linked` against prod **only from CI/main**, after preview validation.
- Seed script (`scripts/seed.mjs`) is idempotent and environment-aware; prod seeding happens
  once at Phase 9 (migration) and never automatically.

## 4. CI (GitHub Actions)

Per PR: `lint` → `test` (Vitest: pricing, inventory, order transitions, webhook idempotency) →
`build` → guard scripts:
- vendor-import guard (vendor SDKs only inside their `lib/<domain>/`),
- checkout-bundle third-party-host guard (PCI posture),
- migration dry-run against a scratch DB.
E2E (Playwright: browse → cart → BYOB → mock-pay → order visible in admin) runs on PRs touching
commerce paths and nightly against dev.

## 5. Local development

`npm install` → copy `.env.example` → `.env.local` (dev Supabase keys) → `supabase db push` +
seed → `npm run dev`. Mock providers make the full purchase flow work offline: mock payment page
auto-succeeds/fails by magic cents values; emails print to `app_events`. Details land in
README as the code materializes (Phase 1).

## 6. Runtime operations

- `/api/health`: DB reachable, cron freshness (reservation sweeper last-run), webhook error
  count — probed externally (UptimeRobot/BetterStack free tier), because a self-hosted status
  page cannot report its own death.
- Sentry: server + client, phone-alert channel restricted to webhook-route and checkout errors.
- Crons (Vercel cron or pg_cron): reservation sweeper (5 min), cart expiry (daily),
  inventory-vs-ledger reconciliation (nightly), backup ship + dead-man ping (nightly),
  stuck-`pending_payment` sweep (15 min).
- Backups/restore: per docs/SECURITY.md §7 — nightly `pg_dump` off-provider, quarterly restore
  drill.
