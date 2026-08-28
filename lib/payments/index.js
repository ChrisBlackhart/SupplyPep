import { mockPaymentProvider } from './mock';

/**
 * Payment adapter selection. The rest of the app imports ONLY this module
 * (CI enforces the boundary). Real adapters register here in Phase 5 —
 * no processor is assumed until underwriting gate G1 passes.
 */
const adapters = {
  mock: mockPaymentProvider,
};

/** @returns {import('./provider').PaymentProvider} */
export function getPaymentProvider() {
  const key = process.env.PAYMENT_PROVIDER || 'mock';
  const adapter = adapters[key];
  if (!adapter) {
    throw new Error(
      `Unknown PAYMENT_PROVIDER "${key}". Available: ${Object.keys(adapters).join(', ')}`
    );
  }
  return adapter;
}
