/**
 * Email provider contract (docs/PROVIDERS.md §4).
 * Business logic emits template + data; adapters own delivery. A real adapter
 * (Resend/Postmark — chosen in Phase 7) implements this same surface after the
 * sending domain is warmed (launch gate G7).
 *
 * @typedef {'order_confirmation'|'payment_failed'|'shipped'|'cancelled'|'refund'|'admin_alert'} EmailTemplate
 *
 * @typedef {Object} EmailProvider
 * @property {string} name
 * @property {(input: {to: string, template: EmailTemplate, data: Object}) => Promise<{id: string, delivered: boolean}>} send
 */

export {};
