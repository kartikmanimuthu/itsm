import { describe, it, expect } from 'vitest';

function getLicenseStatus(seats: number, usedSeats: number): 'ok' | 'over' | 'under' {
  if (usedSeats > seats) return 'over';
  if (usedSeats < seats * 0.5) return 'under';
  return 'ok';
}

describe('License compliance', () => {
  it('returns over when used > seats', () => {
    expect(getLicenseStatus(10, 12)).toBe('over');
  });
  it('returns under when used < 50% of seats', () => {
    expect(getLicenseStatus(10, 4)).toBe('under');
  });
  it('returns ok when within range', () => {
    expect(getLicenseStatus(10, 7)).toBe('ok');
  });
  it('returns ok at exactly 50%', () => {
    expect(getLicenseStatus(10, 5)).toBe('ok');
  });
});
