# SupplyPep — Gates & Launch Checklist (Phase 0)

## 1. Housekeeping — do NOW, independent of the rebuild

- [ ] **H1. Delete the `100off` discount code** (`gid://shopify/DiscountCodeNode/1591630233815`,
      100% off, ACTIVE on the live store). Currently harmless only because its target collection
      is empty and inventory is 0 — it is a landmine, not a fire. *(Shopify admin → Discounts.)*
- [ ] **H2. Download all 38 Shopify CDN files (~48.5 MB).** The only genuinely unrecoverable
      asset class — every cdn.shopify.com URL dies with the store. `scripts/asset-download.mjs`.
- [ ] **H3. Resolve order #1001** ($60, PAID via `manual` gateway, UNFULFILLED since 2026-06-19):
      fulfill it or cancel/refund it inside Shopify.
- [ ] **H4. Owner checks in Shopify admin** (API scopes were denied): installed apps + their
      billing; outstanding gift cards; whether supplypep.com is Shopify-registered (get EPP code
      if so); whether Shopify Payments is set up at all.
- [ ] **H5. Decide whether the half-finished live storefront should stay public** during the
      build (draft $0 products are visible). Password page exists in the theme if not.
- [ ] **H6. BLOCKING PHASE 2 — free a Supabase project slot.** The `SupplyPep` project
      (`dmlqmchxwcdbzzovpkpo`) is paused and cannot resume: Supabase Free allows 2 active
      projects and `kelli` + `MIPathfinder` hold both slots. Choose one:
      (a) upgrade the Pathfinder org to **Supabase Pro** (~$25/mo — needed before launch anyway,
      since Free auto-pauses after ~7 days idle), or (b) pause `kelli` or `MIPathfinder` in the
      Supabase dashboard, then resume `SupplyPep`. Owner decision — do not pause someone else's
      project on their behalf.

## 2. Hard gates (order matters; each can change or kill the plan)

- [ ] **G1. Underwriting sprint (BEFORE building payment code).** Open a primary-candidate
      processor account under the real legal entity + business bank account, describe the catalog
      honestly (COMPLIANCE §5), and push a **real live charge that settles to payout**. Open the
      backup processor account in parallel. Outcomes: PASS → proceed. CONDITIONAL (reserve,
      content demands) → stop, re-price. FAIL everywhere mainstream after de-branding → the
      self-hosted plan changes materially (high-risk acquirer at ~4%+) — reconvene before
      writing more code.
- [ ] **G2. De-branding decision** (COMPLIANCE §4) — owner call, executed during the copy port.
- [ ] **G3. Compliance matrix** (COMPLIANCE §2/§7) reviewed with counsel; `product_restrictions`
      rows seeded; blocked-state list frozen at a rules_version.
- [ ] **G4. Domain/registrar status** established; transfer started if Shopify-managed
      (60-day locks are why this is Phase 0, not Phase 11).
- [ ] **G5. Policies written & published**: Refund/Returns, Terms of Sale, Shipping, Privacy —
      with the real business address. Missing policies alone fail underwriting.
- [ ] **G6. Data hygiene**: real SKUs + weights (+dims) on every active variant (all 0/null
      today); real prices on the 6 draft products; photography for the 9 products without images.
- [ ] **G7. Email domain warmed**: mail subdomain, SPF/DKIM/DMARC, one week of lifecycle sends
      to Gmail/Outlook/Yahoo/iCloud before any customer email.
- [ ] **G8. Shopify fallback preserved**: theme tagged in git as `legacy-theme`; Shopify stays
      paid per MIGRATION §5.

## 3. Pre-cutover engineering checklist (Phase 10 exit criteria)

- [ ] Vitest green: pricing (incl. bundle discount parity: builder quote === server charge),
      inventory reserve/commit/release incl. concurrent reservation test, order state machine,
      webhook verify/duplicate/invalid-signature, refund math incl. partial + tax reversal.
- [ ] Playwright green: browse → PDP → cart → BYOB build+add → grouped cart → mock checkout
      success/failure → order in admin → refund → batch QR deep link → mobile viewport pass.
- [ ] RLS audit: anon key probed against every table (script, not vibes); admin routes probed
      unauthenticated; service-role usage list reviewed.
- [ ] Card-testing defenses live: WAF rules, Turnstile, deferred intent creation, circuit
      breaker tested by simulation.
- [ ] Webhook idempotency proven: provider's replay tool re-sends success event → no double
      inventory decrement, no duplicate email.
- [ ] Redirect map verified on preview; sitemap/canonicals/JSON-LD render.
- [ ] Accessibility pass (keyboard, focus, contrast — parity with the theme), CWV budget met.
- [ ] Backups: nightly dump verified restorable in a scratch project; dead-man alert fires.
- [ ] `/api/health` + external probe + Sentry alert channel live.

## 4. Live smoke tests (real money, ~90 min, at cutover)

1. **$1 happy path** (hidden product, real card, MI address): order pending→paid via webhook;
   exactly one reserve + one commit movement; confirmation email arrives in a real inbox;
   totals/tax correct on the order snapshot.
2. **Full refund** from OUR admin: provider refund executes; webhook writes back; restock
   movement; refund email; tax reversed.
3. **Partial refund** (two-line order, refund one line): correct proration.
4. **BYOB purchase**: three lines share bundle_id; charged discount equals displayed discount.
5. **Decline path** (declining card): no orphan order; reservation released within sweep window.
6. **Replay**: re-send the success webhook — no double effects.
7. **Dispute handlers**: provider test-mode dispute events write back to order history.
8. **Rollback rehearsal** (before announcing): flip DNS back to Shopify, verify, flip forward.

## 5. First 48 hours — watch for silent failures

- External uptime probe (60 s) on `/` + `/health`, SMS alerting.
- Sentry: webhook route + checkout action errors page the owner; all else waits.
- Reservation-sweeper freshness (>15 min stale = alert); stuck `pending_payment` count (should
  be 0); `payment_webhook_events.error` count (should be 0).
- Payment failure-rate watch (card-testing signature) even below the breaker threshold.
- Deliverability: daily self-order confirmations to 4 providers; Google Postmaster on day 2.
- Search Console 404 report at H+24/H+48 (redirect holes).

## 6. Kill criteria — signals to abandon self-hosting and go back

Any of: mainstream processors decline/terminate post-de-branding; a second card-testing or
security incident the owner cannot confidently remediate; monthly ops time persistently exceeds
~8–10 h; a money-correctness bug reaches a second customer; compliance burden (multi-state
nexus + restrictions) outgrows solo capacity. The rollback path (MIGRATION §5) exists precisely
so this decision stays cheap until month 6.
