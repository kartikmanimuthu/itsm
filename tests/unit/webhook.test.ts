import { describe, it, expect } from 'vitest';

function parseWebhookPayload(body: Record<string, unknown>): { title: string; description: string } | null {
  if (typeof body.text === 'string') return { title: 'Webhook Alert', description: body.text };
  if (typeof body.message === 'string') return { title: 'Webhook Alert', description: body.message };
  if (typeof body.summary === 'string') return { title: 'Webhook Alert', description: body.summary };
  return null;
}

describe('Webhook payload parser', () => {
  it('parses Slack-style text field', () => {
    const result = parseWebhookPayload({ text: 'Server down' });
    expect(result).toEqual({ title: 'Webhook Alert', description: 'Server down' });
  });
  it('parses Teams-style message field', () => {
    const result = parseWebhookPayload({ message: 'Disk full' });
    expect(result).toEqual({ title: 'Webhook Alert', description: 'Disk full' });
  });
  it('parses PagerDuty-style summary field', () => {
    const result = parseWebhookPayload({ summary: 'CPU spike' });
    expect(result).toEqual({ title: 'Webhook Alert', description: 'CPU spike' });
  });
  it('returns null for unknown format', () => {
    expect(parseWebhookPayload({ unknown: 'data' })).toBeNull();
  });
});
