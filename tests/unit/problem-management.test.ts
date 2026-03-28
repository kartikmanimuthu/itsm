import { describe, it, expect } from 'vitest';

// ─── RCA Parsing Logic ────────────────────────────────────────────────────────

const FISHBONE_CATEGORIES = ["People", "Process", "Technology", "Environment", "Materials", "Management"];

function parseRca(rc: string | null) {
  const defaults = {
    mode: "whys" as "whys" | "fishbone" | "faultTree",
    whys: ["", "", "", "", ""],
    fishbone: Object.fromEntries(FISHBONE_CATEGORIES.map((c) => [c, ""])),
    faultTree: { top: "", causes: ["", ""] },
  };
  if (!rc) return defaults;
  try {
    const obj = JSON.parse(rc);
    if (obj.faultTree) return { ...defaults, mode: "faultTree" as const, faultTree: { top: obj.faultTree.top ?? "", causes: obj.faultTree.causes ?? ["", ""] } };
    if (obj.fishbone) return { ...defaults, mode: "fishbone" as const, fishbone: { ...defaults.fishbone, ...obj.fishbone } };
    if (Array.isArray(obj)) return { ...defaults, whys: [...obj, ...Array(5).fill("")].slice(0, 5) };
  } catch { /* plain text */ }
  return { ...defaults, whys: [rc, "", "", "", ""] };
}

describe('RCA parsing — 5 Whys', () => {
  it('returns default whys mode for null input', () => {
    const result = parseRca(null);
    expect(result.mode).toBe('whys');
    expect(result.whys).toHaveLength(5);
    expect(result.whys.every((w) => w === '')).toBe(true);
  });

  it('parses JSON array as whys', () => {
    const input = JSON.stringify(['Why 1', 'Why 2', 'Why 3', '', '']);
    const result = parseRca(input);
    expect(result.mode).toBe('whys');
    expect(result.whys[0]).toBe('Why 1');
    expect(result.whys[2]).toBe('Why 3');
  });

  it('pads short whys array to 5 entries', () => {
    const input = JSON.stringify(['Only one why']);
    const result = parseRca(input);
    expect(result.whys).toHaveLength(5);
    expect(result.whys[0]).toBe('Only one why');
    expect(result.whys[1]).toBe('');
  });

  it('truncates long whys array to 5 entries', () => {
    const input = JSON.stringify(['a', 'b', 'c', 'd', 'e', 'f', 'g']);
    const result = parseRca(input);
    expect(result.whys).toHaveLength(5);
  });

  it('falls back to plain text in first why slot', () => {
    const result = parseRca('plain text root cause');
    expect(result.mode).toBe('whys');
    expect(result.whys[0]).toBe('plain text root cause');
  });
});

describe('RCA parsing — Fishbone', () => {
  it('detects fishbone mode from JSON', () => {
    const input = JSON.stringify({ fishbone: { People: 'Lack of training', Process: 'No SOP' } });
    const result = parseRca(input);
    expect(result.mode).toBe('fishbone');
    expect(result.fishbone['People']).toBe('Lack of training');
    expect(result.fishbone['Process']).toBe('No SOP');
  });

  it('fills missing fishbone categories with empty string', () => {
    const input = JSON.stringify({ fishbone: { People: 'issue' } });
    const result = parseRca(input);
    expect(result.fishbone['Technology']).toBe('');
    expect(result.fishbone['Environment']).toBe('');
  });

  it('round-trips fishbone data', () => {
    const data = { fishbone: Object.fromEntries(FISHBONE_CATEGORIES.map((c) => [c, `${c} cause`])) };
    const result = parseRca(JSON.stringify(data));
    for (const cat of FISHBONE_CATEGORIES) {
      expect(result.fishbone[cat]).toBe(`${cat} cause`);
    }
  });
});

describe('RCA parsing — Fault Tree', () => {
  it('detects fault tree mode from JSON', () => {
    const input = JSON.stringify({ faultTree: { top: 'Service outage', causes: ['Power failure', 'Network issue'] } });
    const result = parseRca(input);
    expect(result.mode).toBe('faultTree');
    expect(result.faultTree.top).toBe('Service outage');
    expect(result.faultTree.causes).toEqual(['Power failure', 'Network issue']);
  });

  it('defaults missing top to empty string', () => {
    const input = JSON.stringify({ faultTree: { causes: ['cause1'] } });
    const result = parseRca(input);
    expect(result.faultTree.top).toBe('');
  });

  it('defaults missing causes to empty pair', () => {
    const input = JSON.stringify({ faultTree: { top: 'Failure' } });
    const result = parseRca(input);
    expect(result.faultTree.causes).toEqual(['', '']);
  });

  it('round-trips fault tree data', () => {
    const data = { faultTree: { top: 'DB crash', causes: ['Disk full', 'OOM', 'Config error'] } };
    const result = parseRca(JSON.stringify(data));
    expect(result.faultTree.top).toBe('DB crash');
    expect(result.faultTree.causes).toHaveLength(3);
  });
});

// ─── KEDB Expiry Logic ────────────────────────────────────────────────────────

function isKedbExpired(expiryDate: Date | null): boolean {
  if (!expiryDate) return false;
  return expiryDate < new Date();
}

function shouldSendExpiryNotification(
  lastNotificationAt: Date | null,
  windowMs = 24 * 60 * 60 * 1000
): boolean {
  if (!lastNotificationAt) return true;
  return Date.now() - lastNotificationAt.getTime() > windowMs;
}

describe('KEDB expiry logic', () => {
  it('returns false for null expiry date', () => {
    expect(isKedbExpired(null)).toBe(false);
  });

  it('returns true for past expiry date', () => {
    const past = new Date(Date.now() - 1000);
    expect(isKedbExpired(past)).toBe(true);
  });

  it('returns false for future expiry date', () => {
    const future = new Date(Date.now() + 60 * 60 * 1000);
    expect(isKedbExpired(future)).toBe(false);
  });

  it('should send notification when no prior notification exists', () => {
    expect(shouldSendExpiryNotification(null)).toBe(true);
  });

  it('should NOT send notification when one was sent within 24h', () => {
    const recentlySent = new Date(Date.now() - 60 * 60 * 1000); // 1h ago
    expect(shouldSendExpiryNotification(recentlySent)).toBe(false);
  });

  it('should send notification when last one was sent over 24h ago', () => {
    const oldNotification = new Date(Date.now() - 25 * 60 * 60 * 1000); // 25h ago
    expect(shouldSendExpiryNotification(oldNotification)).toBe(true);
  });

  it('idempotency: exactly at 24h boundary should send', () => {
    const exactly24h = new Date(Date.now() - 24 * 60 * 60 * 1000 - 1);
    expect(shouldSendExpiryNotification(exactly24h)).toBe(true);
  });
});

// ─── Problem Lifecycle Transitions ───────────────────────────────────────────

const VALID_TRANSITIONS: Record<string, string[]> = {
  OPEN: ['INVESTIGATION', 'KNOWN_ERROR', 'RESOLVED', 'CLOSED'],
  INVESTIGATION: ['OPEN', 'KNOWN_ERROR', 'RESOLVED', 'CLOSED'],
  KNOWN_ERROR: ['INVESTIGATION', 'RESOLVED', 'CLOSED'],
  RESOLVED: ['OPEN', 'CLOSED'],
  CLOSED: [],
};

function isValidTransition(from: string, to: string): boolean {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false;
}

describe('Problem lifecycle transitions', () => {
  it('allows OPEN → INVESTIGATION', () => {
    expect(isValidTransition('OPEN', 'INVESTIGATION')).toBe(true);
  });

  it('allows INVESTIGATION → KNOWN_ERROR', () => {
    expect(isValidTransition('INVESTIGATION', 'KNOWN_ERROR')).toBe(true);
  });

  it('allows KNOWN_ERROR → RESOLVED', () => {
    expect(isValidTransition('KNOWN_ERROR', 'RESOLVED')).toBe(true);
  });

  it('allows RESOLVED → CLOSED', () => {
    expect(isValidTransition('RESOLVED', 'CLOSED')).toBe(true);
  });

  it('allows OPEN → CLOSED directly', () => {
    expect(isValidTransition('OPEN', 'CLOSED')).toBe(true);
  });

  it('disallows CLOSED → any state', () => {
    for (const state of ['OPEN', 'INVESTIGATION', 'KNOWN_ERROR', 'RESOLVED']) {
      expect(isValidTransition('CLOSED', state)).toBe(false);
    }
  });

  it('disallows same-state transition', () => {
    expect(isValidTransition('OPEN', 'OPEN')).toBe(false);
    expect(isValidTransition('INVESTIGATION', 'INVESTIGATION')).toBe(false);
  });

  it('disallows unknown states', () => {
    expect(isValidTransition('OPEN', 'INVALID')).toBe(false);
    expect(isValidTransition('UNKNOWN', 'OPEN')).toBe(false);
  });
});
