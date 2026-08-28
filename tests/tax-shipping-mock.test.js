import { describe, it, expect } from 'vitest';
import { mockTaxProvider } from '@/lib/tax/mock.js';
import { mockShippingProvider } from '@/lib/shipping/mock.js';

const miAddress = { line1: '1 Main St', city: 'Escanaba', state: 'MI', postalCode: '49829' };

describe('mock tax adapter', () => {
  it('applies 6% to Michigan destinations, integer-cent rounded', async () => {
    const quote = await mockTaxProvider.quoteTax({
      toAddress: miAddress,
      lineItems: [{ sku: 'SP-1', quantity: 3, unitAmountCents: 299 }], // 897 * 0.06 = 53.82
      shippingCents: 695,
    });
    expect(quote.taxCents).toBe(54);
    expect(Number.isInteger(quote.taxCents)).toBe(true);
    expect(quote.rateSnapshot).toEqual({ provider: 'mock', state: 'MI', rate: 0.06 });
  });

  it('charges zero outside registered nexus states', async () => {
    const quote = await mockTaxProvider.quoteTax({
      toAddress: { ...miAddress, state: 'OH' },
      lineItems: [{ sku: 'SP-1', quantity: 1, unitAmountCents: 9999 }],
      shippingCents: 0,
    });
    expect(quote.taxCents).toBe(0);
    expect(quote.breakdown).toEqual([]);
  });
});

describe('mock shipping adapter', () => {
  it('gives free standard shipping at/over the $50 threshold', async () => {
    const under = await mockShippingProvider.getRates({
      toAddress: miAddress, parcels: [], subtotalCents: 4999,
    });
    const over = await mockShippingProvider.getRates({
      toAddress: miAddress, parcels: [], subtotalCents: 5000,
    });
    expect(under.find((r) => r.rateId === 'mock-standard').amountCents).toBe(695);
    expect(over.find((r) => r.rateId === 'mock-standard').amountCents).toBe(0);
  });

  it('flags an invalid address with actionable messages', async () => {
    const result = await mockShippingProvider.validateAddress({ line1: '', state: 'Michigan' });
    expect(result.valid).toBe(false);
    expect(result.messages.length).toBeGreaterThan(0);
  });
});
