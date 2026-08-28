/**
 * Mock shipping adapter. Deterministic flat rates so cart/checkout phases can
 * build against a stable contract. Real flat-rate config (data-driven) and a
 * label-API adapter arrive in Phases 4/6.
 */

/** @type {import('./provider').ShippingProvider} */
export const mockShippingProvider = {
  name: 'mock',

  async validateAddress(address) {
    const messages = [];
    if (!address?.line1) messages.push('Street address is required.');
    if (!address?.postalCode) messages.push('Postal code is required.');
    if (!/^[A-Z]{2}$/.test(address?.state ?? '')) messages.push('State must be a two-letter code.');
    return { valid: messages.length === 0, normalized: address, messages };
  },

  async getRates({ subtotalCents }) {
    const standard = subtotalCents >= 5000 ? 0 : 695;
    return [
      { rateId: 'mock-standard', carrier: 'MockPost', service: 'Standard (3-5 days)', amountCents: standard, estDays: 4 },
      { rateId: 'mock-priority', carrier: 'MockPost', service: 'Priority (1-2 days)', amountCents: 1295, estDays: 2 },
    ];
  },

  async purchaseLabel({ shipmentId, rateId }) {
    return {
      labelUrl: `about:blank#mock-label-${shipmentId}`,
      trackingNumber: `MOCK${String(Date.now()).slice(-10)}`,
      trackingUrl: 'about:blank#mock-tracking',
      costCents: rateId === 'mock-priority' ? 1295 : 695,
    };
  },

  async trackShipment() {
    return 'created';
  },
};
