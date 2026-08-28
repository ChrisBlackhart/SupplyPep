/**
 * Payment provider contract (docs/PROVIDERS.md §1).
 *
 * Every adapter (mock.js today; a real processor in Phase 5 once underwriting
 * gate G1 passes) implements exactly this surface. Adapters never touch the
 * database, never render UI, and never see raw card data — hosted/tokenized
 * fields only. All amounts are integer cents.
 *
 * @typedef {Object} CheckoutLineItem
 * @property {string} sku
 * @property {string} name
 * @property {number} quantity
 * @property {number} unitAmountCents
 *
 * @typedef {Object} CreateCheckoutInput
 * @property {string} orderId            Our orders.id (uuid)
 * @property {number} amountCents        Server-computed authoritative total
 * @property {string} currency           e.g. 'usd'
 * @property {string} email
 * @property {CheckoutLineItem[]} lineItems
 * @property {string} returnUrl          Where the provider sends the customer back
 *
 * @typedef {Object} CreateCheckoutResult
 * @property {string} providerPaymentId  Provider's payment/intent id
 * @property {string} [redirectUrl]      Hosted-checkout flow
 * @property {string} [clientToken]      Tokenized-field flow
 *
 * @typedef {'pending'|'succeeded'|'failed'|'cancelled'} PaymentStatus
 *
 * @typedef {Object} NormalizedWebhookEvent
 * @property {string} eventId            Provider event id — idempotency key
 * @property {'payment.succeeded'|'payment.failed'|'refund.succeeded'|'refund.failed'|'dispute.created'|'dispute.closed'|'unknown'} eventType
 * @property {string} providerPaymentId
 * @property {Object} data               Provider payload, secrets stripped
 *
 * @typedef {Object} PaymentProvider
 * @property {string} name
 * @property {(input: CreateCheckoutInput) => Promise<CreateCheckoutResult>} createCheckout
 * @property {(providerPaymentId: string) => Promise<PaymentStatus>} getPaymentStatus
 * @property {(rawBody: string, headers: Record<string,string>) => Promise<NormalizedWebhookEvent>} verifyWebhook  Throws on invalid signature
 * @property {(providerPaymentId: string) => Promise<void>} capturePayment  No-op for auto-capture providers
 * @property {(providerPaymentId: string) => Promise<void>} cancelPayment
 * @property {(input: {providerPaymentId: string, amountCents: number, reason?: string}) => Promise<{providerRefundId: string, status: 'succeeded'|'pending'|'failed'}>} refundPayment
 */

export {};
