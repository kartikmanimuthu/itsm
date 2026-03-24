import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart2, TrendingDown, TrendingUp, Clock, Users, AlertTriangle } from "lucide-react";
import { ReportsCharts } from "@/components/reports-charts";

export default async function ReportsPage() {
  const session = await auth();
  const tenantId = (session?.user as any)?.tenantId as string;
  const role = (session?.user as any)?.role as string;

  const [
    totalTickets, resolvedTickets, breachedTickets,
    byPriority, byStatus,
    totalProblems, totalChanges, totalAssets,
    recentTickets, agentPerformance, csatData,
  ] = await Promise.all([
    prisma.ticket.count({ where: { tenantId } }),
    prisma.ticket.count({ where: { tenantId, status: { in: ["RESOLVED", "CLOSED"] } } }),
    prisma.ticket.count({ where: { tenantId, slaBreached: true } }),
    prisma.ticket.groupBy({ by: ["priority"], where: { tenantId }, _count: true }),
    prisma.ticket.groupBy({ by: ["status"], where: { tenantId }, _count: true }),
    prisma.problem.count({ where: { tenantId } }),
    prisma.changeRequest.count({ where: { tenantId } }),
    prisma.asset.count({ where: { tenantId } }),
    prisma.ticket.findMany({
      where: { tenantId },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: { createdAt: true, status: true, priority: true },
    }),
    prisma.ticket.groupBy({
      by: ["assignedToId"],
      where: { tenantId, assignedToId: { not: null }, status: { in: ["RESOLVED", "CLOSED"] } },
      _count: true,
      orderBy: { _count: { assignedToId: "desc" } },
      take: 5,
    }),
    prisma.csatSurvey.aggregate({ where: { tenantId }, _avg: { rating: true }, _count: true }),
  ]);

  const resolutionRate = totalTickets > 0 ? Math.round((resolvedTickets / totalTickets) * 100) : 0;
  const slaBreachRate = totalTickets > 0 ? Math.round((breachedTickets / totalTickets) * 100) : 0;

  // Build chart data
  const priorityData = byPriority.map((r: any) => ({ name: r.priority, count: r._count }));
  const statusData = byStatus.map((r: any) => ({ name: r.status.replace("_", " "), count: r._count }));

  // Ticket volume by day (last 30 days)
  const volumeMap: Record<string, number> = {};
  recentTickets.forEach((t: any) => {
    const day = new Date(t.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" });
    volumeMap[day] = (volumeMap[day] ?? 0) + 1;
  });
  const volumeData = Object.entries(volumeMap).map(([date, count]) => ({ date, count })).reverse();

  const isManager = ["MSP_SUPER_ADMIN", "IT_ADMIN"].includes(role);
  const isTechnician = role === "IT_TECHNICIAN";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Reports & Analytics</h1>
        <p className="text-sm text-muted-foreground mt-0.5">
          {isManager ? "IT Manager Dashboard" : isTechnician ? "Technician Dashboard" : "Executive Overview"}
        </p>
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
            <CardTitle className="text-sm font-medium text-muted-foreground">CSAT Score</CardTitle>
            <Users className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{csatData._avg.rating?.toFixed(1) ?? "—"}</div>
            <p className="text-xs text-muted-foreground mt-1">{csatData._count} responses</p>
          </CardContent>
        </Card>
      </div>

      {isManager && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-4">
              <p className="text-sm text-muted-foreground">Open Tickets</p>
              <p className="text-2xl font-bold">{totalTickets - resolvedTickets}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <p className="text-sm text-muted-foreground">Problems</p>
              <p className="text-2xl font-bold">{totalProblems}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <p className="text-sm text-muted-foreground">Changes</p>
              <p className="text-2xl font-bold">{totalChanges}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4">
              <p className="text-sm text-muted-foreground">Assets</p>
              <p className="text-2xl font-bold">{totalAssets}</p>
            </CardContent>
          </Card>
        </div>
      )}

      <ReportsCharts
        priorityData={priorityData}
        statusData={statusData}
        volumeData={volumeData}
      />
    </div>
  );
}
