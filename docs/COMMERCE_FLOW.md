# SupplyPep — Commerce Flow (Phase 0)

The rules that keep money and stock correct. Everything here is server-side; the browser is a
rendering surface that submits `sku + quantity` and reads back authoritative state.

## 1. Non-negotiable invariants

1. **Never trust the client for money.** Price, discount, tax, shipping, and total are recomputed
   from the database on every cart mutation and again inside the payment-creation transaction.
2. **The webhook is proof of payment.** The redirect/success page is UX only.
3. **Every webhook is idempotent.** First act on a provider event = insert into
   `payment_webhook_events (provider, event_id)`; a unique-violation means already processed → 200, stop.
4. **Inventory changes only via the ledger.** Every change writes `inventory_movements`; `on_hand`
   must always equal the ledger sum.
5. **One pricing function.** `lib/pricing/priceCart()` is pure (cart lines + discounts in →
   itemized totals out) and is used by the cart drawer, the BYOB builder estimate, checkout, and
   order creation. The number displayed is the number charged, by construction.

## 2. Cart

- Cart identified by an httpOnly, `SameSite=Lax`, signed cookie holding `carts.token`.
- Mutations (`addItem`, `updateQuantity`, `removeItem`, `removeBundle`) are Server Actions:
  Zod-validate input → single transaction → return the fully re-priced serialized cart.
  `useOptimistic` gives instant drawer feedback; the server response reconciles.
- Availability is validated on add and re-validated at checkout; the cart never blocks browsing.
- Expired carts (30 days) are swept by cron.

## 3. BYOB bundles

- Builder state ports `legacy-theme/assets/byob.js` 1:1: `selections[]` sized by `bundle_steps`,
  tile select → auto-advance, variant `<select>` per multi-variant product, keyboard accessible.
- "Add bundle" Server Action: generate `bundle_id` (`SP-` + base36 timestamp), insert the three
  lines with `bundle_id` + `bundle_step` in one transaction.
- Cart rendering groups lines by `bundle_id`: one group card, bundle name, single remove action
  (deletes all lines with that `bundle_id`).
- Discount: `discounts.kind='automatic_bundle'` (15%, min 3 items from `bundle-eligible`),
  evaluated inside `priceCart()`. The legacy client-side "estimate" and its divergence bug are
  gone — the builder calls the same server function via a lightweight quote endpoint.

## 4. Inventory lifecycle

```
reserve (checkout start)      commit (payment webhook)         release
on_hand  10                   on_hand  10 → 9                  reserved 1 → 0
reserved  0 → 1               reserved  1 → 0                  (expiry, failure, or cancel)
                              movement: reason='order', -1
```

- **Reserve** inside the checkout transaction, with a guarded conditional update:
  `UPDATE inventory SET reserved = reserved + $q WHERE variant_id = $v AND on_hand - reserved >= $q`
  — zero rows updated ⇒ insufficient stock ⇒ checkout returns a friendly out-of-stock error.
- **Multi-line orders (every BYOB order) lock rows in deterministic order** (sort by `variant_id`)
  to make deadlocks impossible. A bundle reserves all three lines or none.
- Reservations carry `expires_at` (~30 min). A pg_cron job every 5 minutes releases expired
  reservations (`reserved -= q`, `released = true`, movement `reservation_release` where needed).
  **The cron's liveness is monitored** (docs/LAUNCH_CHECKLIST.md) — a silently dead sweeper leaks
  stock until the store shows sold-out with no error anywhere.
- **Commit** on payment success: decrement `on_hand`, zero the reservation, write `order` movement.
- **Restock** on refund/cancel when `refunds.restock` is true: `+q` movement with reason.

## 5. Checkout state machine

```
CART → contact info → shipping address
     → compliance gate: destination vs product_restrictions   (fail = clear message, no order row)
     → server revalidation: products active, variants in stock
     → shipping quote (V1: flat table)  → tax quote (V1: MI 6% table)
     → authoritative totals via priceCart()
     → orders row status=pending_payment  +  inventory reservations   (one transaction)
     → provider.createCheckout(order)  →  hosted/tokenized payment UI
     → [customer pays on provider surface]
     → verified webhook → payments row → order status=paid → inventory commit
     → confirmation email (event-driven, after commit)  →  fulfillment queue
```

Order states (`order_status` enum): `draft → pending_payment → paid | payment_failed`;
`paid → processing → shipped → delivered`; `paid|processing → cancelled`;
`paid.. → partially_refunded → refunded`. Every transition writes `order_status_history`
(from, to, actor, note). Transitions happen in exactly one module: `lib/orders/transition.js`,
which rejects illegal moves.

Failure paths:
- Payment fails/expires → order `payment_failed`, reservations released by webhook or sweeper.
- `pending_payment` older than 30 min with no webhook → swept to `payment_failed` + released.
  Any nonzero count of stuck orders is an alert (webhook outage signal).
- Duplicate webhook → unique-violation on `payment_webhook_events` → acknowledged no-op.
- Webhook for an unknown order → logged to `app_events` at `error`, alerting; never dropped silently.

## 6. Refunds & disputes

- Admin-initiated refund: create `refunds` row → `provider.refundPayment()` → on provider
  confirmation (webhook), transition order, restock if flagged, reverse the exact snapshotted tax
  for the refunded lines, send refund email.
- **Reconciliation webhooks are mandatory** (`refund succeeded/failed`, `dispute created/closed`
  in each provider's vocabulary): a refund issued from the provider's own dashboard at 11pm must
  flow back into `refunds`/`order_status_history`, or the local system of record silently diverges.
- Disputes are handled in the provider dashboard; the webhook records them locally
  (`app_events` + status note) so the admin order view shows the truth.

## 7. COA flow

- Admin uploads PDF → private `coa-documents` bucket → creates `coa_batches` row → sets
  `is_current` (partial unique index enforces one current batch per product) → publishes.
- Product page renders the current batch panel; `/batch/[batch_number]` is the permanent public
  record (indexable, QR-target); PDF served through a signed-URL proxy route so downloads stay
  on supplypep.com and are loggable.
- Legacy QR deep link `/pages/batch-coa-lookup?batch=ID` → 301 → `/batch/ID`.

## 8. Email events (Phase 7)

Triggered by order events after commit, through `lib/email` (queue-and-record in `app_events`;
never fire-and-forget inside the payment webhook's critical section): order confirmation,
payment failed (if provider UX doesn't already cover it), shipped + tracking, cancellation, refund.
