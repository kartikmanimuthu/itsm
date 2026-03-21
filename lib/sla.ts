export function calculateSlaDueAt(createdAt: Date, resolutionMinutes: number, businessHoursOnly = false): Date {
  if (!businessHoursOnly) {
    return new Date(createdAt.getTime() + resolutionMinutes * 60 * 1000);
  }
  // Business hours: Mon-Fri 9am-5pm (8h/day)
  const BUSINESS_START = 9;
  const BUSINESS_END = 17;
  const HOURS_PER_DAY = BUSINESS_END - BUSINESS_START;

  let remaining = resolutionMinutes;
  const cursor = new Date(createdAt);

  // If starting outside business hours, advance to next business start
  const day = cursor.getDay();
  const hour = cursor.getHours();
  if (day === 0 || day === 6 || hour >= BUSINESS_END || hour < BUSINESS_START) {
    if (day === 0) cursor.setDate(cursor.getDate() + 1);
    else if (day === 6) cursor.setDate(cursor.getDate() + 2);
    else if (hour >= BUSINESS_END) cursor.setDate(cursor.getDate() + (day === 5 ? 3 : 1));
    cursor.setHours(BUSINESS_START, 0, 0, 0);
  }

  while (remaining > 0) {
    const d = cursor.getDay();
    if (d === 0 || d === 6) {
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
