import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { Ticket } from "@/app/generated/prisma";

const PRIORITY_COLOR: Record<string, "destructive" | "secondary" | "outline" | "default"> = {
  CRITICAL: "destructive", HIGH: "destructive", MEDIUM: "secondary", LOW: "outline",
};
const STATUS_COLOR: Record<string, "destructive" | "secondary" | "outline" | "default"> = {
  OPEN: "secondary", IN_PROGRESS: "default", PENDING: "outline", RESOLVED: "secondary", CLOSED: "outline",
};

type RecentTicket = Ticket & {
  assignedTo: { name: string | null } | null;
  createdBy: { name: string | null };
};

async function getDashboardStats(tenantId: string) {
  const [openTickets, criticalTickets, pendingChanges, totalAssets, recentTickets, slaBreached] =
    await Promise.all([
      prisma.ticket.count({ where: { tenantId, status: { in: ["OPEN", "IN_PROGRESS"] } } }),
      prisma.ticket.count({ where: { tenantId, priority: "CRITICAL", status: { in: ["OPEN", "IN_PROGRESS"] } } }),
      prisma.changeRequest.count({ where: { tenantId, status: "PENDING_APPROVAL" } }),
      prisma.asset.count({ where: { tenantId, status: "DEPLOYED" } }),
      prisma.ticket.findMany({
        where: { tenantId },
        orderBy: { createdAt: "desc" },
        take: 5,
        include: { assignedTo: { select: { name: true } }, createdBy: { select: { name: true } } },
      }),
      prisma.ticket.count({ where: { tenantId, slaBreached: true, status: { in: ["OPEN", "IN_PROGRESS"] } } }),
    ]);
  return { openTickets, criticalTickets, pendingChanges, totalAssets, recentTickets: recentTickets as RecentTicket[], slaBreached };
}

export default async function DashboardPage() {
  const session = await auth();
  const tenantId = (session?.user as any)?.tenantId as string;
  const stats = await getDashboardStats(tenantId);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-1">Welcome back, {session?.user?.name}</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Open Tickets</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats.openTickets}</div>
            {stats.criticalTickets > 0 && (
              <p className="text-xs text-destructive mt-1">{stats.criticalTickets} critical</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">SLA Breached</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-destructive">{stats.slaBreached}</div>
            <p className="text-xs text-muted-foreground mt-1">active tickets</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Pending Changes</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats.pendingChanges}</div>
            <p className="text-xs text-muted-foreground mt-1">awaiting approval</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Deployed Assets</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats.totalAssets}</div>
            <p className="text-xs text-muted-foreground mt-1">in production</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle className="text-base">Recent Tickets</CardTitle></CardHeader>
        <CardContent>
          {stats.recentTickets.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No tickets yet.</p>
          ) : (
            <div className="space-y-3">
              {stats.recentTickets.map((t: RecentTicket) => (
                <div key={t.id} className="flex items-center justify-between gap-4 py-2 border-b last:border-0">
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{t.title}</p>
                    <p className="text-xs text-muted-foreground">#{t.number} · {t.createdBy.name}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Badge variant={PRIORITY_COLOR[t.priority]} className="text-xs">{t.priority}</Badge>
                    <Badge variant={STATUS_COLOR[t.status]} className="text-xs">{t.status.replace("_", " ")}</Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
