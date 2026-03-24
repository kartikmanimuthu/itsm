import { describe, it, expect } from 'vitest';

/**
 * Simple fuzzy title matching for duplicate detection.
 * Normalizes titles and checks token overlap ratio.
 */
function normalizeTitle(title: string): string[] {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, '')
    .split(/\s+/)
    .filter((w) => w.length > 2); // drop short stop-words
}

function titleSimilarity(a: string, b: string): number {
  const tokensA = normalizeTitle(a);
  const tokensB = normalizeTitle(b);
  if (tokensA.length === 0 || tokensB.length === 0) return 0;

  const setB = new Set(tokensB);
  const overlap = tokensA.filter((t) => setB.has(t)).length;
  return overlap / Math.max(tokensA.length, tokensB.length);
}

function isDuplicate(a: string, b: string, threshold = 0.6): boolean {
  return titleSimilarity(a, b) >= threshold;
}

describe('Duplicate detection — title normalization', () => {
  it('lowercases and tokenizes', () => {
    expect(normalizeTitle('Email Server Down')).toEqual(['email', 'server', 'down']);
  });

  it('strips punctuation but keeps joined letters', () => {
    // Apostrophe is removed, joining "can" and "t" into "cant"
    expect(normalizeTitle("Can't login!")).toEqual(["cant", "login"]);
  });

  it('drops short words (<=2 chars)', () => {
    expect(normalizeTitle('VPN is not working')).toEqual(['vpn', 'not', 'working']);
  });

  it('returns empty for blank input', () => {
    expect(normalizeTitle('')).toEqual([]);
  });
});

describe('Duplicate detection — similarity scoring', () => {
  it('returns 1.0 for identical titles', () => {
    expect(titleSimilarity('Email server down', 'Email server down')).toBe(1);
  });

  it('returns 1.0 for case-insensitive match', () => {
    expect(titleSimilarity('EMAIL SERVER DOWN', 'email server down')).toBe(1);
  });

  it('returns high score for similar titles', () => {
    const score = titleSimilarity(
      'Email server is not responding',
      'Email server not responding to requests',
    );
    expect(score).toBeGreaterThan(0.5);
  });

  it('returns low score for dissimilar titles', () => {
    const score = titleSimilarity(
      'Printer jam on 3rd floor',
      'VPN connection timeout from home',
    );
    expect(score).toBeLessThan(0.3);
  });

  it('returns 0 for empty strings', () => {
    expect(titleSimilarity('', 'something')).toBe(0);
    expect(titleSimilarity('something', '')).toBe(0);
  });
});

describe('Duplicate detection — isDuplicate', () => {
  it('flags similar titles as duplicates', () => {
    expect(isDuplicate(
      'Cannot access email server',
      'Email server cannot be accessed',
    )).toBe(true);
  });

  it('does not flag dissimilar titles', () => {
    expect(isDuplicate(
      'Printer not working',
      'Need new monitor for desk 42',
    )).toBe(false);
  });

  it('respects custom threshold', () => {
    // These share some words but not enough at 0.9 threshold
    expect(isDuplicate(
      'Slow network in building A',
      'Network slow in building A lobby',
      0.9,
    )).toBe(false);
  });

  it('handles case-insensitive matching', () => {
    expect(isDuplicate(
      'VPN CONNECTION FAILED',
      'vpn connection failed',
    )).toBe(true);
  });
});
