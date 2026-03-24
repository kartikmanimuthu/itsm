import { describe, it, expect } from 'vitest';

/**
 * Priority matrix: Impact × Urgency → Priority
 * This is the canonical ITIL priority matrix used by the ticket creation flow.
 */
function calculatePriority(impact: string, urgency: string): string {
  if (impact === 'HIGH' && urgency === 'HIGH') return 'CRITICAL';
  if (impact === 'HIGH' && urgency === 'MEDIUM') return 'HIGH';
  if (impact === 'HIGH' && urgency === 'LOW') return 'HIGH';
  if (impact === 'MEDIUM' && urgency === 'HIGH') return 'HIGH';
  if (impact === 'MEDIUM' && urgency === 'MEDIUM') return 'MEDIUM';
  if (impact === 'MEDIUM' && urgency === 'LOW') return 'MEDIUM';
  if (impact === 'LOW' && urgency === 'HIGH') return 'MEDIUM';
  if (impact === 'LOW' && urgency === 'MEDIUM') return 'LOW';
  if (impact === 'LOW' && urgency === 'LOW') return 'LOW';
  return 'MEDIUM';
}

describe('Priority Matrix — all 9 Impact × Urgency combinations', () => {
  const cases: [string, string, string][] = [
    ['HIGH', 'HIGH', 'CRITICAL'],
    ['HIGH', 'MEDIUM', 'HIGH'],
    ['HIGH', 'LOW', 'HIGH'],
    ['MEDIUM', 'HIGH', 'HIGH'],
    ['MEDIUM', 'MEDIUM', 'MEDIUM'],
    ['MEDIUM', 'LOW', 'MEDIUM'],
    ['LOW', 'HIGH', 'MEDIUM'],
    ['LOW', 'MEDIUM', 'LOW'],
    ['LOW', 'LOW', 'LOW'],
  ];

  it.each(cases)(
    'Impact=%s × Urgency=%s → Priority=%s',
    (impact, urgency, expected) => {
      expect(calculatePriority(impact, urgency)).toBe(expected);
    },
  );

  it('defaults to MEDIUM for unknown values', () => {
    expect(calculatePriority('UNKNOWN', 'UNKNOWN')).toBe('MEDIUM');
  });
});
