import { describe, it, expect } from 'vitest';

// Test the shape of notification data (pure logic, no DB)
function buildNotificationPayload(userId: string, title: string, body: string, link?: string) {
  if (!userId || !title || !body) throw new Error('userId, title, and body are required');
  return { userId, title, body, link: link ?? null, read: false };
}

describe('Notification payload builder', () => {
  it('builds correct payload', () => {
    const n = buildNotificationPayload('user-1', 'SLA Breach', 'Ticket #5 has breached SLA');
    expect(n).toMatchObject({ userId: 'user-1', title: 'SLA Breach', read: false, link: null });
  });
  it('includes link when provided', () => {
    const n = buildNotificationPayload('user-1', 'Title', 'Body', '/tickets/123');
    expect(n.link).toBe('/tickets/123');
  });
  it('throws when required fields missing', () => {
    expect(() => buildNotificationPayload('', 'Title', 'Body')).toThrow();
  });
});
