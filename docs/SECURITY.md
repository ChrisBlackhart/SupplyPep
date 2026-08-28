# SupplyPep — Security Model (Phase 0)

## 1. Trust zones

| Zone | May do |
|---|---|
| Anonymous browser | Read published catalog/content; submit `sku+qty` cart mutations bound to its own cart cookie; start checkout for its own cart. |
| Customer (later) | Above + read own orders/addresses via `auth.uid()` scoping. |
| Server (Next.js Server Actions / route handlers) | All privileged commerce operations. Runs with restricted DB roles (below). |
| Admin (Supabase Auth user present in `admins`) | `/admin` UI → server-verified actions: products, inventory adjustments, refunds, fulfillment, batches. |
| Payment/shipping providers | Deliver signed webhooks to dedicated endpoints; verified then idempotently processed. |

## 2. Database access & RLS

- **RLS enabled on every table, default deny.**
- `anon` (public storefront reads): SELECT policies only on published/active rows of `products`,
  `product_variants`, `product_images`, `product_specs`, `collections` (`is_system=false`),
  `collection_products`, `product_tags`, published `coa_batches`, `menus`, published `pages`,
  `related_products`, and an `inventory_available` view exposing availability booleans/counts —
  **not** costs, not other tables. No INSERT/UPDATE/DELETE anywhere for `anon`.
- Carts/orders/customers/inventory/payments: **no anon or authenticated policies at all** —
  reachable exclusively through server code.
- **Server does not blanket-use `service_role`.** Lesson from adversarial review: "RLS everywhere +
  service_role everywhere" cancels out. Instead:
  - a custom `commerce_rw` Postgres role with table-scoped grants (carts, orders, inventory,
    payments, shipments, app_events) used by normal server paths via a dedicated connection string;
  - `service_role` confined to a short audited list: migrations/seed, storage signing, admin auth
    bootstrap.
- Admin authorization is enforced twice: middleware on `/admin` routes (session → `admins` lookup)
  AND inside every admin Server Action (never trust the layout gate alone).
- Constraints as last-line defense (already in schema): non-negative stock, `reserved <= on_hand`,
  unique webhook `event_id`, one current batch per product, positive quantities, append-only
  movements (no UPDATE/DELETE grants to any app role).

## 3. Secrets

- All secrets in Vercel env vars (per-environment); never in the DB, never in the client bundle.
  Only `NEXT_PUBLIC_*` values may reach the browser: Supabase URL + anon key, publishable payment
  key when a real provider lands. Service-role and `commerce_rw` connection strings, payment
  secret keys, webhook signing secrets, shipping/email API keys: server-only.
- `.env.example` documents every variable with a comment; no real values in git.
- Never log payment payload secrets or full customer records; `payments.raw` is stored with
  secret fields stripped by the adapter.

## 4. PCI posture

- **Hosted or tokenized payment fields only** (SAQ A posture). No PAN/CVV/track data ever
  transits, renders through, or rests in SupplyPep systems. No custom card forms, ever.
- If an embedded tokenized field (vs full redirect) is chosen at Phase 5: obtain the processor's
  written attestation covering PCI DSS v4.0.1 SAQ-A script-integrity eligibility (req 6.4.3 /
  11.6.1), keep the checkout route free of ALL third-party scripts (no analytics, no pixels,
  no tag manager), enforce a strict CSP on `/checkout`, and add a CI check that fails the build
  if a third-party host appears in the checkout bundle. If that discipline feels heavy, use the
  full-redirect flow — it is the simpler compliant answer and conversion at this scale won't
  notice.
- Annual SAQ A self-attestation goes on the operations calendar.

## 5. Card-testing & abuse defense (day-one, not later)

An unprotected checkout endpoint on a small custom store is the classic kill: scripted $1
authorizations validating stolen cards → dispute fees + processor termination within days.

- Cloudflare in front of the app (free/pro): WAF + rate-limit rules on cart mutation and
  payment-creation routes. Managed edge defense beats hand-rolled middleware.
- CAPTCHA (Turnstile) on payment creation.
- Deferred payment-intent creation: rendering `/checkout` creates nothing; only an explicit
  submit with a validated cart does.
- Circuit breaker: >40% payment failures over 20 attempts in 5 minutes ⇒ trip checkout closed,
  alert the owner. Manual reset.
- Velocity caps per IP/cart/email; disposable-email blocklist optional later.

## 6. Application security

- Zod validation on every Server Action input and webhook body (plain-JS boundary discipline).
- Signed httpOnly cart cookie; no order data in localStorage.
- CSRF: Server Actions' built-in origin checks + SameSite cookies.
- Security headers site-wide: CSP (script-src 'self' + payment provider on checkout only),
  HSTS, X-Frame-Options DENY (except provider frames as required), Referrer-Policy.
- Supabase Storage: `coa-documents` and label files in private buckets; short-TTL signed URLs
  issued by server routes; `product-images` public-read only.
- Dependency posture: minimal deps, `npm audit` in CI, Renovate/Dependabot monthly batch.

## 7. Observability & recovery (security-relevant)

- `app_events` records every checkout, webhook, email, inventory, and admin action with actor.
- Sentry (or equivalent) with a phone-alerting channel scoped to: unhandled errors in the webhook
  route and in checkout Server Actions.
- Independent third-party uptime probe on `/` and `/health` (the self-hosted health page cannot
  report its own death).
- Backups: Supabase daily backups + nightly `pg_dump` shipped to a second provider (e.g.
  Cloudflare R2) by cron with a dead-man alert; quarterly restore drill into a scratch project.
  PITR ($) deferred until revenue justifies it.
- Kill switch: an env-flagged maintenance mode that closes checkout but keeps the site readable.
