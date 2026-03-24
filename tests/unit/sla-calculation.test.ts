import { describe, it, expect } from 'vitest';
import { calculateSlaDueAt, getSlaStatus } from '@/lib/sla';

describe('calculateSlaDueAt', () => {
  describe('non-business-hours mode (24/7)', () => {
    it('adds resolution minutes directly', () => {
      const created = new Date('2026-03-24T10:00:00Z');
      const due = calculateSlaDueAt(created, 120);
      expect(due.getTime()).toBe(created.getTime() + 120 * 60 * 1000);
    });

    it('handles overnight resolution', () => {
      const created = new Date('2026-03-24T23:00:00Z');
      const due = calculateSlaDueAt(created, 180); // 3 hours
      expect(due).toEqual(new Date('2026-03-25T02:00:00Z'));
    });

    it('handles zero minutes', () => {
      const created = new Date('2026-03-24T10:00:00Z');
      const due = calculateSlaDueAt(created, 0);
      expect(due.getTime()).toBe(created.getTime());
    });
  });

  describe('business-hours mode (Mon-Fri 9am-5pm)', () => {
    it('adds minutes within same business day', () => {
      // Tuesday 10am + 120min = Tuesday 12pm
      const created = new Date('2026-03-24T10:00:00');
      const due = calculateSlaDueAt(created, 120, true);
      expect(due.getHours()).toBe(12);
      expect(due.getMinutes()).toBe(0);
    });

    it('rolls over to next business day when exceeding end of day', () => {
      // Tuesday 4pm + 120min = only 60min left today, 60min into Wednesday
      const created = new Date('2026-03-24T16:00:00');
      const due = calculateSlaDueAt(created, 120, true);
      expect(due.getDay()).toBe(3); // Wednesday
      expect(due.getHours()).toBe(10); // 9am + 60min
    });

    it('skips weekends — Friday afternoon to Monday', () => {
      // Friday 4pm + 120min = 60min left Friday, skip Sat/Sun, 60min into Monday
      const created = new Date('2026-03-27T16:00:00'); // Friday
      const due = calculateSlaDueAt(created, 120, true);
      expect(due.getDay()).toBe(1); // Monday
      expect(due.getHours()).toBe(10); // 9am + 60min
    });

    it('advances to next business day when starting on Saturday', () => {
      const created = new Date('2026-03-28T12:00:00'); // Saturday
      const due = calculateSlaDueAt(created, 60, true);
      expect(due.getDay()).toBe(1); // Monday
      expect(due.getHours()).toBe(10); // 9am + 60min
    });

    it('advances to next business day when starting on Sunday', () => {
      const created = new Date('2026-03-29T12:00:00'); // Sunday
      const due = calculateSlaDueAt(created, 60, true);
      expect(due.getDay()).toBe(1); // Monday
      expect(due.getHours()).toBe(10);
    });

    it('advances to next business start when created after business hours', () => {
      // Tuesday 7pm → starts counting from Wednesday 9am
      const created = new Date('2026-03-24T19:00:00'); // Tuesday after hours
      const due = calculateSlaDueAt(created, 60, true);
      expect(due.getDay()).toBe(3); // Wednesday
      expect(due.getHours()).toBe(10); // 9am + 60min
    });

    it('advances to next business start when created before business hours', () => {
      // Tuesday 6am → starts counting from Tuesday 9am
      const created = new Date('2026-03-24T06:00:00');
      const due = calculateSlaDueAt(created, 60, true);
      expect(due.getDay()).toBe(2); // Tuesday
      expect(due.getHours()).toBe(10);
    });

    it('handles multi-day SLA spanning a full week', () => {
      // Monday 9am + 2400min = 40 business hours = 5 full 8h days
      // Mon(8h) + Tue(8h) + Wed(8h) + Thu(8h) + Fri(8h) = ends Friday 5pm
      const created = new Date('2026-03-23T09:00:00'); // Monday
      const due = calculateSlaDueAt(created, 2400, true);
      expect(due.getDay()).toBe(5); // Friday
      expect(due.getHours()).toBe(17); // 5pm end of business
    });
  });
});

describe('getSlaStatus', () => {
  it('returns ok when slaDueAt is null', () => {
    expect(getSlaStatus(null, 'OPEN')).toBe('ok');
  });

  it('returns ok for RESOLVED tickets even if past due', () => {
    const pastDue = new Date(Date.now() - 60 * 60 * 1000);
    expect(getSlaStatus(pastDue, 'RESOLVED')).toBe('ok');
  });

  it('returns ok for CLOSED tickets even if past due', () => {
    const pastDue = new Date(Date.now() - 60 * 60 * 1000);
    expect(getSlaStatus(pastDue, 'CLOSED')).toBe('ok');
  });

  it('returns breached when past due date for open ticket', () => {
    const pastDue = new Date(Date.now() - 2 * 60 * 60 * 1000);
    expect(getSlaStatus(pastDue, 'OPEN')).toBe('breached');
  });

  it('returns breached for IN_PROGRESS ticket past due', () => {
    const pastDue = new Date(Date.now() - 1000);
    expect(getSlaStatus(pastDue, 'IN_PROGRESS')).toBe('breached');
  });

  it('returns warning when less than 1 hour remaining', () => {
    const almostDue = new Date(Date.now() + 30 * 60 * 1000); // 30min left
    expect(getSlaStatus(almostDue, 'OPEN')).toBe('warning');
  });

  it('returns ok when more than 1 hour remaining', () => {
    const farOut = new Date(Date.now() + 2 * 60 * 60 * 1000); // 2h left
    expect(getSlaStatus(farOut, 'OPEN')).toBe('ok');
  });

  it('returns warning for PENDING ticket near breach', () => {
    const almostDue = new Date(Date.now() + 10 * 60 * 1000); // 10min left
    expect(getSlaStatus(almostDue, 'PENDING')).toBe('warning');
  });
});
