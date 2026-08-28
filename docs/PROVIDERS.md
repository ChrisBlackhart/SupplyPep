# SupplyPep — Provider Boundaries (Phase 0)

Principle: **SupplyPep owns commerce; vendors provide services.** Each vendor-touched domain gets
one interface in `lib/<domain>/`, a `mock.js` that fully implements it, and vendor adapters beside
it. Application code imports only `lib/<domain>/index.js` (which selects the adapter from env
config). CI fails the build if a vendor SDK is imported anywhere outside its `lib/<domain>/`.

```
lib/payments/   index.js  provider.js(contract)  mock.js  [stripe.js] [authorizenet.js] …
lib/shipping/   index.js  provider.js            mock.js  flat.js     [easypost.js|shippo.js]
lib/tax/        index.js  provider.js            mock.js  internal.js [taxjar.js|avalara.js]
lib/email/      index.js  provider.js            mock.js  [resend.js]
```

## 1. Payments — the interface (contract, not vendor)

```js
// lib/payments/provider.js — every adapter implements exactly this surface.
// All amounts integer cents. All methods async. Adapter never touches our DB.
createCheckout({ orderId, amountCents, currency, email, lineItems, returnUrl })
  // → { providerPaymentId, clientToken?|redirectUrl? }  (hosted or tokenized-field flow)
getPaymentStatus(providerPaymentId)      // → 'pending'|'succeeded'|'failed'|'cancelled'
verifyWebhook(rawBody, headers)          // → { eventId, eventType, providerPaymentId, data } | throws
capturePayment(providerPaymentId)        // no-op for auto-capture adapters
cancelPayment(providerPaymentId)
refundPayment({ providerPaymentId, amountCents, reason }) // → { providerRefundId, status }
```

Rules (spec §5, reinforced by research):
- **No processor is assumed.** Phase 4 builds the entire checkout against `mock.js`
  (deterministic: magic test amounts trigger success/failure/duplicate-webhook scenarios).
  Phase 5 adds the real adapter only after underwriting approval.
- **Hosted or tokenized fields only.** Card numbers never transit SupplyPep servers, never appear
  in our DOM as raw values we handle, and are never stored. No PANs, no CVV, no track data — ever.
- Normalized event vocabulary in our code: `payment.succeeded`, `payment.failed`,
  `refund.succeeded`, `refund.failed`, `dispute.created`, `dispute.closed`. Adapters map vendor
  events into it; unmapped events are logged, acknowledged, ignored.
- Swapping processors must touch: one adapter file, env vars, and the checkout's payment-UI leaf
  component. Nothing in products/cart/orders/inventory/admin.
- Honesty note (from the adversarial review): a swap is an adapter swap for *code*, but each
  processor still brings its own underwriting, fraud tooling, and dashboard workflow. Keep a
  second processor account opened and verified (not integrated) as a warm backup.

### Processor landscape for THIS catalog (researched 2026-08; re-verify at Phase 5)

| Candidate | Read | Notes |
|---|---|---|
| Stripe | Viable, primary candidate | Medical devices are **restricted, not prohibited**; OTC needles/syringes are legal to sell. Risk driver is peptide-adjacent *branding* (see COMPLIANCE). Payment Element/Checkout, good webhooks, Radar included. |
| Square | Viable backup | Open account early; run a real charge; keep warm. |
| Authorize.Net (+ MI local acquirer) | Fallback | Traditional underwriting = a human reads the site; tolerable rates. |
| PayPal/Braintree | Risky | Paraphernalia clause + hold-happy reputation for this vertical. Not primary. |
| Helcim | **Ruled out** | Policy explicitly prohibits peptide-adjacent + paraphernalia categories. |
| Paddle / Lemon Squeezy | **Ruled out** | Digital-goods-only merchants of record; physical goods excluded. |
| Adyen | Ruled out (for now) | ~$1M+/yr volume expectations, monthly minimums. |
| High-risk acquirers (4%+) | Last resort | Only if every mainstream processor declines after de-branding. |

**Gate (LAUNCH_CHECKLIST G3):** no real-processor integration work until an account for this
catalog, honestly described, has an **approved application and one settled live payout**. Note:
the store's only Shopify order used the `manual` gateway — no processor anywhere has ever
underwritten this catalog. Treat approval as an unknown, not a formality.

## 2. Shipping

```js
validateAddress(address)                  // → { valid, normalized?, messages[] }   (nice-to-have)
getRates({ toAddress, parcels })          // → [{ service, carrier, amountCents, estDays }]
purchaseLabel({ shipmentId, rateId })     // → { labelUrl, trackingNumber, trackingUrl, costCents }
trackShipment(trackingNumber)             // → normalized status
verifyWebhook(rawBody, headers)           // tracking events → shipment status updates
```
- **V1 adapter = `flat.js`**: rate table in `data/shipping-rates.js` (e.g. flat + free-over-X),
  labels bought manually (Pirate Ship — free, USPS/UPS commercial rates), tracking number pasted
  into the admin order screen. This is honest and launch-sufficient at low volume.
- Phase 6 adapter: EasyPost or Shippo (choose then; both fit the interface). Prereq that gates ANY
  rate engine: real `weight_grams` + dimensions on every active variant (all are 0 today).

## 3. Tax

```js
quoteTax({ toAddress, lineItems, shippingCents })  // → { taxCents, breakdown, rateSnapshot }
// optional for filing-grade providers: createTransaction(order), refundTransaction(refund)
```
- **V1 adapter = `internal.js`**: destination-state lookup against our `tax_rates` config —
  Michigan 6%, single-rate, no local jurisdictions (verify with MI Treasury before launch;
  note MI excludes separately-stated delivery charges from the taxable base — confirm and encode).
  Collect only where registered: Michigan.
- Nexus watch is an *operational* duty (docs/LAUNCH_CHECKLIST): quarterly, compare per-state sales
  against thresholds (~$100k or 200 txns in many states). Approaching a second state ⇒ integrate
  TaxJar/Avalara/Stripe-Tax behind this same interface, and register before collecting.
- Filing/remittance is a legal obligation no calculation API discharges. Michigan filing is a
  simple recurring task at V1 volume; calendar it.

## 4. Email

```js
send({ to, template, data })   // template ∈ order_confirmation | payment_failed | shipped |
                               //            cancelled | refund | admin_alert
```
- V1 during build: `mock.js` logs to `app_events`. Phase 7: `resend.js` (or Postmark — decide then).
- Templates are SupplyPep-branded React-email/HTML files in `lib/email/templates/`, rendered
  server-side; business logic never composes HTML inline.
- Deliverability is infrastructure: dedicated subdomain (e.g. `mail.supplypep.com`), SPF, DKIM,
  DMARC (`p=none` → tighten), one week of warm-up sends to Gmail/Outlook/Yahoo/iCloud before any
  customer email. A confirmation landing in spam throws no exception — treat warm-up as a gate.

## 5. Provider status surface

`/admin/settings` shows, per domain: active adapter, config-present booleans (never secret
values), last webhook received, last error from `app_events`. Secrets live only in Vercel env
vars — never in the database.
