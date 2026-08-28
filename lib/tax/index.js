import { mockTaxProvider } from './mock';

const adapters = {
  mock: mockTaxProvider,
};

/** @returns {import('./provider').TaxProvider} */
export function getTaxProvider() {
  const key = process.env.TAX_PROVIDER || 'mock';
  const adapter = adapters[key];
  if (!adapter) {
    throw new Error(`Unknown TAX_PROVIDER "${key}". Available: ${Object.keys(adapters).join(', ')}`);
  }
  return adapter;
}
