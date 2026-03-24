export function calculateSlaDueAt(
  createdAt: Date,
  resolutionMinutes: number,
  businessHoursOnly = false,
  holidays: Date[] = []
): Date {
  if (!businessHoursOnly) {
    return new Date(createdAt.getTime() + resolutionMinutes * 60 * 1000);
  }
  const BUSINESS_START = 9;
  const BUSINESS_END = 17;

  const holidaySet = new Set(holidays.map((d) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`));
  function isHoliday(d: Date) {
    return holidaySet.has(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`);
  }
  function isNonWorkDay(d: Date) {
    const day = d.getDay();
    return day === 0 || day === 6 || isHoliday(d);
  }

  let remaining = resolutionMinutes;
  const cursor = new Date(createdAt);

  // If starting outside business hours, advance to next business start
  const day = cursor.getDay();
  const hour = cursor.getHours();
  if (isNonWorkDay(cursor) || hour >= BUSINESS_END || hour < BUSINESS_START) {
    if (hour >= BUSINESS_END || isNonWorkDay(cursor)) {
      cursor.setDate(cursor.getDate() + 1);
    }
    cursor.setHours(BUSINESS_START, 0, 0, 0);
    while (isNonWorkDay(cursor)) {
      cursor.setDate(cursor.getDate() + 1);
    }
  }

  while (remaining > 0) {
    if (isNonWorkDay(cursor)) {
      cursor.setDate(cursor.getDate() + 1);
      cursor.setHours(BUSINESS_START, 0, 0, 0);
      continue;
    }
    const minutesLeftToday = (BUSINESS_END - cursor.getHours()) * 60 - cursor.getMinutes();
    if (remaining <= minutesLeftToday) {
      cursor.setMinutes(cursor.getMinutes() + remaining);
      remaining = 0;
    } else {
      remaining -= minutesLeftToday;
      cursor.setDate(cursor.getDate() + 1);
      cursor.setHours(BUSINESS_START, 0, 0, 0);
    }
  }
  return cursor;
}

export function getSlaStatus(slaDueAt: Date | null, status: string): 'ok' | 'warning' | 'breached' {
  if (!slaDueAt || ['RESOLVED', 'CLOSED'].includes(status)) return 'ok';
  const now = Date.now();
  const due = slaDueAt.getTime();
  const remaining = due - now;
  if (remaining < 0) return 'breached';
  if (remaining < 60 * 60 * 1000) return 'warning';
  return 'ok';
}

export function getEscalationLevel(slaDueAt: Date, escalationRules: { percent: number; notifyRole: string }[] | null): string | null {
  if (!escalationRules || !slaDueAt) return null;
  const now = Date.now();
  const due = slaDueAt.getTime();
  const total = due - (due - 24 * 60 * 60 * 1000); // approximate
  const elapsed = now - (due - total);
  const pct = (elapsed / total) * 100;

  const sorted = [...escalationRules].sort((a, b) => b.percent - a.percent);
  for (const rule of sorted) {
    if (pct >= rule.percent) return rule.notifyRole;
  }
  return null;
}
