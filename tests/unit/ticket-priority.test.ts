import { describe, it, expect } from 'vitest';

function calculatePriority(impact: string, urgency: string): string {
  if (impact === 'HIGH' && urgency === 'HIGH') return 'CRITICAL';
  if (impact === 'HIGH' || urgency === 'HIGH') return 'HIGH';
  if (impact === 'LOW' && urgency === 'LOW') return 'LOW';
  return 'MEDIUM';
}

describe('Priority Matrix', () => {
  it('HIGH impact + HIGH urgency = CRITICAL', () => {
    expect(calculatePriority('HIGH', 'HIGH')).toBe('CRITICAL');
  });
  it('HIGH impact + MEDIUM urgency = HIGH', () => {
    expect(calculatePriority('HIGH', 'MEDIUM')).toBe('HIGH');
  });
  it('MEDIUM impact + MEDIUM urgency = MEDIUM', () => {
    expect(calculatePriority('MEDIUM', 'MEDIUM')).toBe('MEDIUM');
  });
  it('LOW impact + LOW urgency = LOW', () => {
    expect(calculatePriority('LOW', 'LOW')).toBe('LOW');
  });
});
