import { describe, it, expect } from 'vitest';

/**
 * Round-robin assignment logic.
 * Given a list of team members and the last assigned index, returns the next assignee.
 */
function roundRobinAssign(
  members: { id: string; name: string }[],
  lastAssignedIndex: number,
): { id: string; name: string } | null {
  if (members.length === 0) return null;
  const nextIndex = (lastAssignedIndex + 1) % members.length;
  return members[nextIndex];
}

/**
 * Category-based assignment: maps a category to a team.
 */
function assignByCategory(
  categoryId: string,
  rules: { categoryId: string; teamId: string }[],
): string | null {
  const rule = rules.find((r) => r.categoryId === categoryId);
  return rule?.teamId ?? null;
}

/**
 * VIP flag: bumps priority one level up.
 */
function applyVipPriority(
  currentPriority: string,
  isVip: boolean,
): string {
  if (!isVip) return currentPriority;
  const escalation: Record<string, string> = {
    LOW: 'MEDIUM',
    MEDIUM: 'HIGH',
    HIGH: 'CRITICAL',
    CRITICAL: 'CRITICAL',
  };
  return escalation[currentPriority] ?? currentPriority;
}

describe('Round-robin assignment', () => {
  const members = [
    { id: 'u1', name: 'Alice' },
    { id: 'u2', name: 'Bob' },
    { id: 'u3', name: 'Charlie' },
  ];

  it('assigns first member when lastAssignedIndex is -1', () => {
    expect(roundRobinAssign(members, -1)).toEqual({ id: 'u1', name: 'Alice' });
  });

  it('cycles through members in order', () => {
    expect(roundRobinAssign(members, 0)).toEqual({ id: 'u2', name: 'Bob' });
    expect(roundRobinAssign(members, 1)).toEqual({ id: 'u3', name: 'Charlie' });
  });

  it('wraps around to first member after last', () => {
    expect(roundRobinAssign(members, 2)).toEqual({ id: 'u1', name: 'Alice' });
  });

  it('returns null for empty team', () => {
    expect(roundRobinAssign([], 0)).toBeNull();
  });

  it('handles single-member team', () => {
    const solo = [{ id: 'u1', name: 'Alice' }];
    expect(roundRobinAssign(solo, 0)).toEqual({ id: 'u1', name: 'Alice' });
  });
});

describe('Category-based assignment', () => {
  const rules = [
    { categoryId: 'cat-network', teamId: 'team-infra' },
    { categoryId: 'cat-software', teamId: 'team-apps' },
    { categoryId: 'cat-hardware', teamId: 'team-desktop' },
  ];

  it('returns correct team for matching category', () => {
    expect(assignByCategory('cat-network', rules)).toBe('team-infra');
    expect(assignByCategory('cat-software', rules)).toBe('team-apps');
    expect(assignByCategory('cat-hardware', rules)).toBe('team-desktop');
  });

  it('returns null for unmatched category', () => {
    expect(assignByCategory('cat-unknown', rules)).toBeNull();
  });

  it('returns null for empty rules', () => {
    expect(assignByCategory('cat-network', [])).toBeNull();
  });
});

describe('VIP priority escalation', () => {
  it('does not change priority for non-VIP', () => {
    expect(applyVipPriority('LOW', false)).toBe('LOW');
    expect(applyVipPriority('MEDIUM', false)).toBe('MEDIUM');
    expect(applyVipPriority('HIGH', false)).toBe('HIGH');
    expect(applyVipPriority('CRITICAL', false)).toBe('CRITICAL');
  });

  it('escalates LOW to MEDIUM for VIP', () => {
    expect(applyVipPriority('LOW', true)).toBe('MEDIUM');
  });

  it('escalates MEDIUM to HIGH for VIP', () => {
    expect(applyVipPriority('MEDIUM', true)).toBe('HIGH');
  });

  it('escalates HIGH to CRITICAL for VIP', () => {
    expect(applyVipPriority('HIGH', true)).toBe('CRITICAL');
  });

  it('keeps CRITICAL as CRITICAL for VIP (max level)', () => {
    expect(applyVipPriority('CRITICAL', true)).toBe('CRITICAL');
  });
});
