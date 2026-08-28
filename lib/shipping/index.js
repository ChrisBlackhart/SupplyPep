import { mockShippingProvider } from './mock';

const adapters = {
  mock: mockShippingProvider,
};

/** @returns {import('./provider').ShippingProvider} */
export function getShippingProvider() {
  const key = process.env.SHIPPING_PROVIDER || 'mock';
  const adapter = adapters[key];
  if (!adapter) {
    throw new Error(
      `Unknown SHIPPING_PROVIDER "${key}". Available: ${Object.keys(adapters).join(', ')}`
    );
  }
  return adapter;
}
