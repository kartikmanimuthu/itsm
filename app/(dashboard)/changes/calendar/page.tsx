import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buttonVariants } from "@/lib/button-variants";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfWeek(year: number, month: number) {
  const day = new Date(year, month, 1).getDay();
  return day === 0 ? 6 : day - 1;
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

function rangesOverlap(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date) {
  return aStart <= bEnd && bStart <= aEnd;
}

export default async function ChangeCalendarPage() {
  const session = await auth();
  const tenantId = (session?.user as any)?.tenantId as string;

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const startOfMonth = new Date(year, month, 1);
  const endOfMonth = new Date(year, month + 1, 0, 23, 59, 59, 999);

  const [changes, freezeWindows] = await Promise.all([
    prisma.changeRequest.findMany({
      where: {
        tenantId,
        scheduledStart: { gte: startOfMonth, lte: endOfMonth },
      },
      orderBy: { scheduledStart: "asc" },
      select: { id: true, title: true, scheduledStart: true, scheduledEnd: true, type: true, status: true },
    }),
    prisma.freezeWindow.findMany({
      where: {
        tenantId,
        OR: [
          { startDate: { gte: startOfMonth, lte: endOfMonth } },
          { endDate: { gte: startOfMonth, lte: endOfMonth } },
          { startDate: { lte: startOfMonth }, endDate: { gte: endOfMonth } },
        ],
      },
      orderBy: { startDate: "asc" },
    }),
  ]);

  // Detect conflicts: overlapping high-risk (NORMAL/EMERGENCY) changes on the same day
  const conflicts = new Set<string>();
  const riskChanges = changes.filter((c) => c.type !== "STANDARD" && c.scheduledStart && c.scheduledEnd);
  for (let i = 0; i < riskChanges.length; i++) {
    for (let j = i + 1; j < riskChanges.length; j++) {
      const a = riskChanges[i];
      const b = riskChanges[j];
      if (rangesOverlap(
        new Date(a.scheduledStart!), new Date(a.scheduledEnd!),
        new Date(b.scheduledStart!), new Date(b.scheduledEnd!)
      )) {
        conflicts.add(a.id);
        conflicts.add(b.id);
      }
    }
  }

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfWeek(year, month);

  // Group changes by day
  const changesByDay: Record<number, typeof changes> = {};
  for (const c of changes) {
    if (c.scheduledStart) {
      const day = new Date(c.scheduledStart).getDate();
      if (!changesByDay[day]) changesByDay[day] = [];
      changesByDay[day].push(c);
    }
  }

  // Determine which days fall in a freeze window
  const frozenDays = new Set<number>();
  for (const fw of freezeWindows) {
    const fwStart = new Date(fw.startDate);
    const fwEnd = new Date(fw.endDate);
    for (let d = 1; d <= daysInMonth; d++) {
      const dayDate = new Date(year, month, d);
      if (dayDate >= fwStart && dayDate <= fwEnd) {
        frozenDays.add(d);
      }
    }
  }

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Link href="/changes" className={cn(buttonVariants({ variant: "ghost", size: "icon" }))}>
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold">Change Calendar</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{MONTH_NAMES[month]} {year}</p>
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-4 text-xs">
        <div className="flex items-center gap-1">
          <span className="w-3 h-3 rounded bg-primary/10 border border-primary/30" />
          <span>Change</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="w-3 h-3 rounded bg-blue-100 border border-blue-300 dark:bg-blue-950 dark:border-blue-800" />
          <span>Freeze Window</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="w-3 h-3 rounded bg-red-100 border border-red-300 dark:bg-red-950 dark:border-red-800" />
          <span>Conflict</span>
        </div>
      </div>

      {/* Freeze windows list */}
      {freezeWindows.length > 0 && (
        <Card>
          <CardContent className="py-3 px-4">
            <p className="text-xs font-medium text-muted-foreground mb-2">Active Freeze Windows</p>
            <div className="space-y-1">
              {freezeWindows.map((fw) => (
                <div key={fw.id} className="flex items-center gap-2 text-sm">
                  <Badge variant="outline" className="text-[10px] bg-blue-50 dark:bg-blue-950">FREEZE</Badge>
                  <span className="font-medium">{fw.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {new Date(fw.startDate).toLocaleDateString()} - {new Date(fw.endDate).toLocaleDateString()}
                  </span>
                  {fw.reason && <span className="text-xs text-muted-foreground">({fw.reason})</span>}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-7 gap-px bg-border rounded overflow-hidden">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
              <div key={d} className="bg-muted px-2 py-1.5 text-xs font-medium text-center text-muted-foreground">
                {d}
              </div>
            ))}
            {cells.map((day, i) => {
              const isFrozen = day ? frozenDays.has(day) : false;
              return (
                <div
                  key={i}
                  className={cn(
                    "bg-background min-h-[80px] p-1.5",
                    !day && "bg-muted/30",
                    isFrozen && "bg-blue-50/50 dark:bg-blue-950/20"
                  )}
                >
                  {day && (
                    <>
                      <div className="flex items-center gap-1">
                        <span className={cn(
                          "text-xs font-medium",
                          day === now.getDate() && "bg-primary text-primary-foreground rounded-full w-5 h-5 inline-flex items-center justify-center"
                        )}>
                          {day}
                        </span>
                        {isFrozen && (
                          <span className="text-[9px] text-blue-600 dark:text-blue-400 font-medium">FREEZE</span>
                        )}
                      </div>
                      <div className="mt-1 space-y-0.5">
                        {(changesByDay[day] ?? []).map((c) => (
                          <Link
                            key={c.id}
                            href={`/changes/${c.id}`}
                            className={cn(
                              "block text-[10px] leading-tight px-1 py-0.5 rounded truncate transition-colors",
                              conflicts.has(c.id)
                                ? "bg-red-100 text-red-700 hover:bg-red-200 dark:bg-red-950 dark:text-red-400 dark:hover:bg-red-900"
                                : "bg-primary/10 text-primary hover:bg-primary/20"
                            )}
                          >
                            {conflicts.has(c.id) && "!! "}
                            {c.title}
                          </Link>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
