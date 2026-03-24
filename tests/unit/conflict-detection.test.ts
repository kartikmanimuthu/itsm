import { describe, it, expect } from 'vitest';

interface ChangeWindow {
  id: string;
  title: string;
  scheduledStart: Date;
  scheduledEnd: Date;
}

interface FreezeWindow {
  name: string;
  startDate: Date;
  endDate: Date;
}

/**
 * Detects overlapping change windows.
 */
function findConflicts(change: ChangeWindow, others: ChangeWindow[]): ChangeWindow[] {
  return others.filter(
    (o) =>
      o.id !== change.id &&
      change.scheduledStart < o.scheduledEnd &&
      change.scheduledEnd > o.scheduledStart,
  );
}

/**
 * Checks if a change falls within a freeze window.
 */
function isInFreezeWindow(change: ChangeWindow, freezes: FreezeWindow[]): FreezeWindow | null {
  return (
    freezes.find(
      (f) => change.scheduledStart < f.endDate && change.scheduledEnd > f.startDate,
    ) ?? null
  );
}

describe('Change conflict detection — overlapping windows', () => {
  const baseChange: ChangeWindow = {
    id: 'c1',
    title: 'Deploy v2',
    scheduledStart: new Date('2026-03-25T10:00:00Z'),
    scheduledEnd: new Date('2026-03-25T12:00:00Z'),
  };

  it('detects fully overlapping change', () => {
    const others: ChangeWindow[] = [
      {
        id: 'c2',
        title: 'DB migration',
        scheduledStart: new Date('2026-03-25T09:00:00Z'),
        scheduledEnd: new Date('2026-03-25T13:00:00Z'),
      },
    ];
    expect(findConflicts(baseChange, others)).toHaveLength(1);
  });

  it('detects partially overlapping change (starts during)', () => {
    const others: ChangeWindow[] = [
      {
        id: 'c2',
        title: 'Network update',
        scheduledStart: new Date('2026-03-25T11:00:00Z'),
        scheduledEnd: new Date('2026-03-25T14:00:00Z'),
      },
    ];
    expect(findConflicts(baseChange, others)).toHaveLength(1);
  });

  it('detects partially overlapping change (ends during)', () => {
    const others: ChangeWindow[] = [
      {
        id: 'c2',
        title: 'Patch',
        scheduledStart: new Date('2026-03-25T08:00:00Z'),
        scheduledEnd: new Date('2026-03-25T11:00:00Z'),
      },
    ];
    expect(findConflicts(baseChange, others)).toHaveLength(1);
  });

  it('does not flag non-overlapping change (before)', () => {
    const others: ChangeWindow[] = [
      {
        id: 'c2',
        title: 'Early deploy',
        scheduledStart: new Date('2026-03-25T06:00:00Z'),
        scheduledEnd: new Date('2026-03-25T09:00:00Z'),
      },
    ];
    expect(findConflicts(baseChange, others)).toHaveLength(0);
  });

  it('does not flag non-overlapping change (after)', () => {
    const others: ChangeWindow[] = [
      {
        id: 'c2',
        title: 'Late deploy',
        scheduledStart: new Date('2026-03-25T13:00:00Z'),
        scheduledEnd: new Date('2026-03-25T15:00:00Z'),
      },
    ];
    expect(findConflicts(baseChange, others)).toHaveLength(0);
  });

  it('does not flag itself', () => {
    expect(findConflicts(baseChange, [baseChange])).toHaveLength(0);
  });

  it('returns multiple conflicts', () => {
    const others: ChangeWindow[] = [
      {
        id: 'c2',
        title: 'A',
        scheduledStart: new Date('2026-03-25T10:30:00Z'),
        scheduledEnd: new Date('2026-03-25T11:30:00Z'),
      },
      {
        id: 'c3',
        title: 'B',
        scheduledStart: new Date('2026-03-25T11:00:00Z'),
        scheduledEnd: new Date('2026-03-25T13:00:00Z'),
      },
    ];
    expect(findConflicts(baseChange, others)).toHaveLength(2);
  });
});

describe('Freeze window detection', () => {
  const change: ChangeWindow = {
    id: 'c1',
    title: 'Deploy',
    scheduledStart: new Date('2026-12-24T10:00:00Z'),
    scheduledEnd: new Date('2026-12-24T12:00:00Z'),
  };

  it('detects change within freeze window', () => {
    const freezes: FreezeWindow[] = [
      {
        name: 'Holiday freeze',
        startDate: new Date('2026-12-23T00:00:00Z'),
        endDate: new Date('2026-12-26T00:00:00Z'),
      },
    ];
    const result = isInFreezeWindow(change, freezes);
    expect(result).not.toBeNull();
    expect(result!.name).toBe('Holiday freeze');
  });

  it('returns null when no freeze applies', () => {
    const freezes: FreezeWindow[] = [
      {
        name: 'Q1 freeze',
        startDate: new Date('2026-01-01T00:00:00Z'),
        endDate: new Date('2026-01-05T00:00:00Z'),
      },
    ];
    expect(isInFreezeWindow(change, freezes)).toBeNull();
  });

  it('returns null for empty freeze list', () => {
    expect(isInFreezeWindow(change, [])).toBeNull();
  });
});
