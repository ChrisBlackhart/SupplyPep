import { describe, it, expect, afterEach } from 'vitest';
import { getPaymentProvider } from '@/lib/payments/index.js';
import { getShippingProvider } from '@/lib/shipping/index.js';
import { getTaxProvider } from '@/lib/tax/index.js';
import { getEmailProvider } from '@/lib/email/index.js';

const VARS = ['PAYMENT_PROVIDER', 'SHIPPING_PROVIDER', 'TAX_PROVIDER', 'EMAIL_PROVIDER'];

afterEach(() => {
  for (const v of VARS) delete process.env[v];
});

describe('provider selection', () => {
  it('defaults every domain to the mock adapter', () => {
    for (const v of VARS) delete process.env[v];
    expect(getPaymentProvider().name).toBe('mock');
    expect(getShippingProvider().name).toBe('mock');
    expect(getTaxProvider().name).toBe('mock');
    expect(getEmailProvider().name).toBe('mock');
  });

  it('throws loudly on an unknown adapter instead of silently falling back', () => {
    process.env.PAYMENT_PROVIDER = 'stripe'; // not registered until Phase 5 — must throw
    expect(() => getPaymentProvider()).toThrow(/Unknown PAYMENT_PROVIDER/);
    process.env.SHIPPING_PROVIDER = 'easypost';
    expect(() => getShippingProvider()).toThrow(/Unknown SHIPPING_PROVIDER/);
    process.env.TAX_PROVIDER = 'taxjar';
    expect(() => getTaxProvider()).toThrow(/Unknown TAX_PROVIDER/);
    process.env.EMAIL_PROVIDER = 'resend';
    expect(() => getEmailProvider()).toThrow(/Unknown EMAIL_PROVIDER/);
  });
});
