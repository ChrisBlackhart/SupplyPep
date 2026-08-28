import { describe, it, expect } from 'vitest';
import {
  mockPaymentProvider as pay,
  buildMockWebhookDelivery,
} from '@/lib/payments/mock.js';

describe('mock payment adapter — contract lifecycle', () => {
  const base = {
    orderId: 'order-1',
    currency: 'usd',
    email: 'test@example.com',
    lineItems: [{ sku: 'SP-1', name: 'Test', quantity: 1, unitAmountCents: 2499 }],
    returnUrl: '/checkout/return',
  };

  it('creates a checkout and succeeds for a normal amount', async () => {
    const result = await pay.createCheckout({ ...base, amountCents: 2499 });
    expect(result.providerPaymentId).toMatch(/^mockpay_/);
    expect(await pay.getPaymentStatus(result.providerPaymentId)).toBe('succeeded');
  });

  it('fails deterministically for amounts ending in 13', async () => {
    const result = await pay.createCheckout({ ...base, amountCents: 2513 });
    expect(await pay.getPaymentStatus(result.providerPaymentId)).toBe('failed');
  });

  it('stays pending for amounts ending in 77 until captured', async () => {
    const result = await pay.createCheckout({ ...base, amountCents: 1077 });
    expect(await pay.getPaymentStatus(result.providerPaymentId)).toBe('pending');
    await pay.capturePayment(result.providerPaymentId);
    expect(await pay.getPaymentStatus(result.providerPaymentId)).toBe('succeeded');
  });

  it('rejects a non-positive or non-integer amount', async () => {
    await expect(pay.createCheckout({ ...base, amountCents: 0 })).rejects.toThrow();
    await expect(pay.createCheckout({ ...base, amountCents: 12.5 })).rejects.toThrow();
  });

  it('refunds a succeeded payment, refuses over-refund and unknown payments', async () => {
    const { providerPaymentId } = await pay.createCheckout({ ...base, amountCents: 5000 });
    const good = await pay.refundPayment({ providerPaymentId, amountCents: 2000 });
    expect(good.status).toBe('succeeded');
    expect(good.providerRefundId).toMatch(/^mockref_/);

    const over = await pay.refundPayment({ providerPaymentId, amountCents: 999999 });
    expect(over.status).toBe('failed');

    const unknown = await pay.refundPayment({ providerPaymentId: 'nope', amountCents: 100 });
    expect(unknown.status).toBe('failed');
  });
});

describe('mock payment adapter — webhook verification', () => {
  const event = {
    id: 'evt_1',
    type: 'payment.succeeded',
    providerPaymentId: 'mockpay_x',
    data: { amountCents: 2499 },
  };

  it('verifies a correctly signed webhook and normalizes it', async () => {
    const { rawBody, headers } = buildMockWebhookDelivery(event);
    const normalized = await pay.verifyWebhook(rawBody, headers);
    expect(normalized).toEqual({
      eventId: 'evt_1',
      eventType: 'payment.succeeded',
      providerPaymentId: 'mockpay_x',
      data: { amountCents: 2499 },
    });
  });

  it('throws on a tampered body', async () => {
    const { rawBody, headers } = buildMockWebhookDelivery(event);
    const tampered = rawBody.replace('2499', '1');
    await expect(pay.verifyWebhook(tampered, headers)).rejects.toThrow(/signature/);
  });

  it('throws on a missing/forged signature', async () => {
    const { rawBody } = buildMockWebhookDelivery(event);
    await expect(pay.verifyWebhook(rawBody, {})).rejects.toThrow(/signature/);
    await expect(
      pay.verifyWebhook(rawBody, { 'x-mock-signature': 'f'.repeat(64) })
    ).rejects.toThrow(/signature/);
  });

  it('normalizes unrecognized event types to "unknown" instead of guessing', async () => {
    const { rawBody, headers } = buildMockWebhookDelivery({ ...event, type: 'weird.event' });
    const normalized = await pay.verifyWebhook(rawBody, headers);
    expect(normalized.eventType).toBe('unknown');
  });
});
