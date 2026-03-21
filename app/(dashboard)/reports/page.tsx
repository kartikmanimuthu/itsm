import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart2, TrendingDown, TrendingUp, Clock } from "lucide-react";

export default async function ReportsPage() {
  const session = await auth();
  const tenantId = (session?.user as any)?.tenantId as string;

  const [totalTickets, resolvedTickets, breachedTickets, byPriority, byStatus] = await Promise.all([
    prisma.ticket.count({ where: { tenantId } }),
    prisma.ticket.count({ where: { tenantId, status: { in: ["RESOLVED", "CLOSED"] } } }),
    prisma.ticket.count({ where: { tenantId, slaBreached: true } }),
    prisma.ticket.groupBy({ by: ["priority"], where: { tenantId }, _count: true }),
    prisma.ticket.groupBy({ by: ["status"], where: { tenantId }, _count: true }),
  ]);

  const resolutionRate = totalTickets > 0 ? Math.round((resolvedTickets / totalTickets) * 100) : 0;
  const slaBreachRate = totalTickets > 0 ? Math.round((breachedTickets / totalTickets) * 100) : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Reports & Analytics</h1>
        <p className="text-sm text-muted-foreground mt-0.5">IT Manager overview</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Total Tickets</CardTitle>
            <BarChart2 className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent><div className="text-3xl font-bold">{totalTickets}</div></CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Resolution Rate</CardTitle>
            <TrendingUp className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{resolutionRate}%</div>
            <p className="text-xs text-muted-foreground mt-1">{resolvedTickets} resolved</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">SLA Breach Rate</CardTitle>
            <TrendingDown className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className={`text-3xl font-bold ${slaBreachRate > 10 ? "text-destructive" : ""}`}>
              {slaBreachRate}%
            </div>
            <p className="text-xs text-muted-foreground mt-1">{breachedTickets} breached</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Open Tickets</CardTitle>
            <Clock className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{totalTickets - resolvedTickets}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle className="text-sm">By Priority</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {byPriority.map((row: { priority: string; _count: number }) => (
              <div key={row.priority} className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{row.priority}</span>
                <span className="font-medium">{row._count}</span>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-sm">By Status</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {byStatus.map((row: { status: string; _count: number }) => (
              <div key={row.status} className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{row.status.replace("_", " ")}</span>
                <span className="font-medium">{row._count}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
