import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';

/**
 * Mock payment adapter — deterministic, dependency-free, fully implements the
 * contract in provider.js so checkout (Phase 4) and tests can exercise the
 * complete lifecycle before any real processor exists.
 *
 * Deterministic behaviors (by amount's last two digits):
 *   …13 → createCheckout succeeds but payment FAILS
 *   …77 → payment stays 'pending' until capturePayment is called
 *   anything else → payment succeeds immediately
 *
 * Webhooks are signed HMAC-SHA256 with MOCK_PAYMENT_WEBHOOK_SECRET using the
 * same verify-then-act shape a real adapter uses, so idempotency and
 * bad-signature paths are testable for real.
 */

const state = new Map(); // providerPaymentId -> { status, amountCents }

function secret() {
  return process.env.MOCK_PAYMENT_WEBHOOK_SECRET || 'dev-only-mock-webhook-secret';
}

export function signMockWebhook(payloadString) {
  return createHmac('sha256', secret()).update(payloadString, 'utf8').digest('hex');
}

/** Test helper: build a signed webhook delivery for a given event. */
export function buildMockWebhookDelivery(event) {
  const rawBody = JSON.stringify(event);
  return { rawBody, headers: { 'x-mock-signature': signMockWebhook(rawBody) } };
}

/** @type {import('./provider').PaymentProvider} */
export const mockPaymentProvider = {
  name: 'mock',

  async createCheckout({ orderId, amountCents, currency, email }) {
    if (!Number.isInteger(amountCents) || amountCents <= 0) {
      throw new Error('mock payments: amountCents must be a positive integer');
    }
    if (!orderId || !email || !currency) {
      throw new Error('mock payments: orderId, email, and currency are required');
    }
    const providerPaymentId = `mockpay_${randomUUID()}`;
    const lastTwo = amountCents % 100;
    const status = lastTwo === 13 ? 'failed' : lastTwo === 77 ? 'pending' : 'succeeded';
    state.set(providerPaymentId, { status, amountCents });
    return {
      providerPaymentId,
      redirectUrl: `/checkout/mock-return?payment=${providerPaymentId}`,
    };
  },

  async getPaymentStatus(providerPaymentId) {
    return state.get(providerPaymentId)?.status ?? 'failed';
  },

  async verifyWebhook(rawBody, headers) {
    const given = headers['x-mock-signature'] ?? '';
    const expected = signMockWebhook(rawBody);
    const a = Buffer.from(given, 'utf8');
    const b = Buffer.from(expected, 'utf8');
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new Error('mock payments: invalid webhook signature');
    }
    const parsed = JSON.parse(rawBody);
    const known = [
      'payment.succeeded',
      'payment.failed',
      'refund.succeeded',
      'refund.failed',
      'dispute.created',
      'dispute.closed',
    ];
    return {
      eventId: String(parsed.id ?? ''),
      eventType: known.includes(parsed.type) ? parsed.type : 'unknown',
      providerPaymentId: String(parsed.providerPaymentId ?? ''),
      data: parsed.data ?? {},
    };
  },

  async capturePayment(providerPaymentId) {
    const record = state.get(providerPaymentId);
    if (record?.status === 'pending') record.status = 'succeeded';
  },

  async cancelPayment(providerPaymentId) {
    const record = state.get(providerPaymentId);
    if (record && record.status !== 'succeeded') record.status = 'cancelled';
  },

  async refundPayment({ providerPaymentId, amountCents }) {
    const record = state.get(providerPaymentId);
    if (!record || record.status !== 'succeeded') {
      return { providerRefundId: '', status: 'failed' };
    }
    if (!Number.isInteger(amountCents) || amountCents <= 0 || amountCents > record.amountCents) {
      return { providerRefundId: '', status: 'failed' };
    }
    return { providerRefundId: `mockref_${randomUUID()}`, status: 'succeeded' };
  },
};
