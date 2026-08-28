/**
 * Tax provider contract (docs/PROVIDERS.md §3).
 * V1 real implementation will be an internal single-state table (Michigan 6%)
 * behind this same interface; a vendor adapter (TaxJar/Avalara/…) only when a
 * second nexus state approaches. Calculation ≠ filing — filing stays a
 * calendared owner obligation regardless of adapter.
 *
 * @typedef {Object} TaxQuoteInput
 * @property {import('@/lib/shipping/provider').Address} toAddress
 * @property {{sku: string, quantity: number, unitAmountCents: number}[]} lineItems
 * @property {number} shippingCents
 *
 * @typedef {Object} TaxQuote
 * @property {number} taxCents
 * @property {{label: string, rate: number, taxCents: number}[]} breakdown
 * @property {Object} rateSnapshot   Frozen onto the order for exact refund reversal
 *
 * @typedef {Object} TaxProvider
 * @property {string} name
 * @property {(input: TaxQuoteInput) => Promise<TaxQuote>} quoteTax
 */

export {};
