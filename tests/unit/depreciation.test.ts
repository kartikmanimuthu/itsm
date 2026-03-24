import { describe, it, expect } from 'vitest';

/**
 * Straight-line depreciation: (cost - salvage) / useful life years
 * Returns current book value given years elapsed.
 */
function straightLineValue(
  cost: number,
  salvageValue: number,
  usefulLifeYears: number,
  yearsElapsed: number,
): number {
  if (usefulLifeYears <= 0) return cost;
  const annualDepreciation = (cost - salvageValue) / usefulLifeYears;
  const totalDepreciation = Math.min(annualDepreciation * yearsElapsed, cost - salvageValue);
  return Math.max(cost - totalDepreciation, salvageValue);
}

/**
 * Declining balance depreciation: applies a fixed rate each year.
 * Rate = 1 / useful life (simplified double-declining uses 2/life).
 */
function decliningBalanceValue(
  cost: number,
  salvageValue: number,
  usefulLifeYears: number,
  yearsElapsed: number,
): number {
  if (usefulLifeYears <= 0) return cost;
  const rate = 2 / usefulLifeYears; // double-declining
  let value = cost;
  for (let i = 0; i < yearsElapsed; i++) {
    const depreciation = value * rate;
    value = Math.max(value - depreciation, salvageValue);
  }
  return Math.round(value * 100) / 100;
}

describe('Straight-line depreciation', () => {
  it('calculates correct book value after 1 year', () => {
    // $10,000 cost, $1,000 salvage, 5 year life, 1 year elapsed
    // Annual dep = (10000 - 1000) / 5 = 1800
    expect(straightLineValue(10000, 1000, 5, 1)).toBe(8200);
  });

  it('calculates correct book value at midpoint', () => {
    expect(straightLineValue(10000, 1000, 5, 2.5)).toBe(5500);
  });

  it('reaches salvage value at end of life', () => {
    expect(straightLineValue(10000, 1000, 5, 5)).toBe(1000);
  });

  it('does not go below salvage value after useful life', () => {
    expect(straightLineValue(10000, 1000, 5, 10)).toBe(1000);
  });

  it('returns cost when zero years elapsed', () => {
    expect(straightLineValue(10000, 1000, 5, 0)).toBe(10000);
  });

  it('handles zero salvage value', () => {
    expect(straightLineValue(5000, 0, 5, 5)).toBe(0);
  });

  it('handles zero useful life (returns cost)', () => {
    expect(straightLineValue(5000, 1000, 0, 3)).toBe(5000);
  });
});

describe('Declining balance depreciation', () => {
  it('depreciates faster in early years', () => {
    const year1 = decliningBalanceValue(10000, 1000, 5, 1);
    const year2 = decliningBalanceValue(10000, 1000, 5, 2);
    const depYear1 = 10000 - year1;
    const depYear2 = year1 - year2;
    // Year 1 depreciation should be larger than year 2
    expect(depYear1).toBeGreaterThan(depYear2);
  });

  it('does not go below salvage value', () => {
    const value = decliningBalanceValue(10000, 1000, 5, 20);
    expect(value).toBeGreaterThanOrEqual(1000);
  });

  it('returns cost when zero years elapsed', () => {
    expect(decliningBalanceValue(10000, 1000, 5, 0)).toBe(10000);
  });

  it('applies double-declining rate correctly for year 1', () => {
    // Rate = 2/5 = 0.4, so year 1 value = 10000 - 4000 = 6000
    expect(decliningBalanceValue(10000, 0, 5, 1)).toBe(6000);
  });
});
