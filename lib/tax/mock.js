/**
 * Mock tax adapter. Mirrors the intended V1 behavior (destination-state lookup,
 * Michigan-only nexus) with a hardcoded table so checkout development has a
 * realistic contract. The production `internal` adapter (Phase 4/8) reads the
 * same shape from config/DB and encodes the verified Michigan rules
 * (incl. delivery-charge treatment) — see docs/PROVIDERS.md §3.
 */

const MOCK_RATES = { MI: 0.06 };

/** @type {import('./provider').TaxProvider} */
export const mockTaxProvider = {
  name: 'mock',

  async quoteTax({ toAddress, lineItems }) {
    const rate = MOCK_RATES[toAddress?.state] ?? 0;
    const taxableCents = lineItems.reduce(
      (sum, line) => sum + line.unitAmountCents * line.quantity,
      0
    );
    // Round half-up per line total; single jurisdiction so one rounding step.
    const taxCents = Math.round(taxableCents * rate);
    return {
      taxCents,
      breakdown: rate
        ? [{ label: `${toAddress.state} state sales tax (mock)`, rate, taxCents }]
        : [],
      rateSnapshot: { provider: 'mock', state: toAddress?.state ?? null, rate },
    };
  },
};
