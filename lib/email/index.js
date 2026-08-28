import { mockEmailProvider } from './mock';

const adapters = {
  mock: mockEmailProvider,
};

/** @returns {import('./provider').EmailProvider} */
export function getEmailProvider() {
  const key = process.env.EMAIL_PROVIDER || 'mock';
  const adapter = adapters[key];
  if (!adapter) {
    throw new Error(`Unknown EMAIL_PROVIDER "${key}". Available: ${Object.keys(adapters).join(', ')}`);
  }
  return adapter;
}
