import { randomUUID } from 'node:crypto';

/**
 * Mock email adapter: records sends in memory and logs to the server console.
 * From Phase 2 (once the DB exists) sends are also mirrored into app_events so
 * the admin can see what "went out" during development.
 */

const outbox = [];

export function mockEmailOutbox() {
  return [...outbox];
}

/** @type {import('./provider').EmailProvider} */
export const mockEmailProvider = {
  name: 'mock',

  async send({ to, template, data }) {
    const record = { id: `mockmail_${randomUUID()}`, to, template, data, at: new Date().toISOString() };
    outbox.push(record);
    console.log(`[email:mock] ${template} -> ${to}`);
    return { id: record.id, delivered: true };
  },
};
