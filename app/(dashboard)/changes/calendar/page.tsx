import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { cn } from "@/lib/utils";

function getDaysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate();
}

function getFirstDayOfWeek(year: number, month: number) {
  const day = new Date(year, month, 1).getDay();
  // Convert Sunday=0 to Monday-based (Mon=0, Sun=6)
  return day === 0 ? 6 : day - 1;
}

const MONTH_NAMES = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

export default async function ChangeCalendarPage() {
  const session = await auth();
  const tenantId = (session?.user as any)?.tenantId as string;

  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const startOfMonth = new Date(year, month, 1);
  const endOfMonth = new Date(year, month + 1, 0, 23, 59, 59, 999);

  const changes = await prisma.changeRequest.findMany({
    where: {
      tenantId,
      scheduledStart: { gte: startOfMonth, lte: endOfMonth },
    },
    orderBy: { scheduledStart: "asc" },
    select: { id: true, title: true, scheduledStart: true, type: true, status: true },
  });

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

      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-7 gap-px bg-border rounded overflow-hidden">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => (
              <div key={d} className="bg-muted px-2 py-1.5 text-xs font-medium text-center text-muted-foreground">
                {d}
              </div>
            ))}
            {cells.map((day, i) => (
              <div key={i} className={cn("bg-background min-h-[80px] p-1.5", !day && "bg-muted/30")}>
                {day && (
                  <>
                    <span className={cn(
                      "text-xs font-medium",
                      day === now.getDate() && "bg-primary text-primary-foreground rounded-full w-5 h-5 inline-flex items-center justify-center"
                    )}>
                      {day}
                    </span>
                    <div className="mt-1 space-y-0.5">
                      {(changesByDay[day] ?? []).map((c) => (
                        <Link
                          key={c.id}
                          href={`/changes/${c.id}`}
                          className="block text-[10px] leading-tight px-1 py-0.5 rounded bg-primary/10 text-primary truncate hover:bg-primary/20 transition-colors"
                        >
                          {c.title}
                        </Link>
                      ))}
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
