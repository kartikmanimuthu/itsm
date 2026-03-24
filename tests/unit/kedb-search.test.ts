import { describe, it, expect } from 'vitest';

interface KedbEntry {
  id: string;
  title: string;
  workaround: string | null;
  isKnownError: boolean;
}

/**
 * Simple KEDB search: case-insensitive substring match on title.
 * Mirrors the Prisma `contains` + `mode: insensitive` used in the API.
 */
function searchKedb(entries: KedbEntry[], query: string): KedbEntry[] {
  if (!query.trim()) return [];
  const q = query.toLowerCase();
  return entries.filter(
    (e) => e.isKnownError && e.title.toLowerCase().includes(q),
  );
}

describe('KEDB search', () => {
  const entries: KedbEntry[] = [
    { id: '1', title: 'Email server intermittent timeout', workaround: 'Restart mail relay', isKnownError: true },
    { id: '2', title: 'VPN disconnects on macOS Sequoia', workaround: 'Downgrade client to v3.2', isKnownError: true },
    { id: '3', title: 'Printer driver crash on Windows 11', workaround: null, isKnownError: true },
    { id: '4', title: 'Investigating slow database queries', workaround: null, isKnownError: false },
  ];

  it('finds matching entries by substring', () => {
    const results = searchKedb(entries, 'email');
    expect(results).toHaveLength(1);
    expect(results[0].id).toBe('1');
  });

  it('is case-insensitive', () => {
    const results = searchKedb(entries, 'VPN');
    expect(results).toHaveLength(1);
    expect(results[0].id).toBe('2');
  });

  it('returns multiple matches', () => {
    const results = searchKedb(entries, 'on');
    // "timeout", "disconnects on macOS", "crash on Windows"
    expect(results.length).toBeGreaterThanOrEqual(2);
  });

  it('excludes non-known-error entries', () => {
    const results = searchKedb(entries, 'slow');
    expect(results).toHaveLength(0);
  });

  it('returns empty for blank query', () => {
    expect(searchKedb(entries, '')).toHaveLength(0);
    expect(searchKedb(entries, '   ')).toHaveLength(0);
  });

  it('returns empty when no match', () => {
    expect(searchKedb(entries, 'zzzzz')).toHaveLength(0);
  });
});
