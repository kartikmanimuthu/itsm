import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/lib/button-variants";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Ticket } from "@/app/generated/prisma";
import { getSlaStatus } from "@/lib/sla";

const PRIORITY_COLOR: Record<string, "destructive" | "secondary" | "outline" | "default"> = {
  CRITICAL: "destructive", HIGH: "destructive", MEDIUM: "secondary", LOW: "outline",
};
const STATUS_COLOR: Record<string, "destructive" | "secondary" | "outline" | "default"> = {
  OPEN: "secondary", IN_PROGRESS: "default", PENDING: "outline", RESOLVED: "secondary", CLOSED: "outline",
};
const SLA_DOT: Record<string, string> = {
  ok: "bg-green-500",
  warning: "bg-amber-500",
  breached: "bg-red-500",
};

type TicketRow = Ticket & {
  assignedTo: { name: string | null } | null;
  createdBy: { name: string | null };
  category: { name: string } | null;
};

export default async function TicketsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; priority?: string; q?: string }>;
}) {
  const session = await auth();
  const tenantId = (session?.user as any)?.tenantId as string;
  const params = await searchParams;

  const where: Record<string, unknown> = { tenantId };
  if (params.status) where.status = params.status;
  if (params.priority) where.priority = params.priority;
  if (params.q) where.title = { contains: params.q, mode: "insensitive" };

  const tickets = await prisma.ticket.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 50,
    include: {
      assignedTo: { select: { name: true } },
      createdBy: { select: { name: true } },
      category: { select: { name: true } },
    },
  }) as TicketRow[];

  const STATUSES = ["", "OPEN", "IN_PROGRESS", "PENDING", "RESOLVED", "CLOSED"];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Tickets</h1>
          <p className="text-sm text-muted-foreground mt-0.5">{tickets.length} tickets</p>
        </div>
        <Link href="/tickets/new" className={cn(buttonVariants({ size: "sm" }))}>
          <Plus className="w-4 h-4 mr-1" />New Ticket
        </Link>
      </div>

      <div className="flex items-center gap-3">
        <form method="GET" className="flex-1 max-w-xs">
          <Input name="q" placeholder="Search tickets…" defaultValue={params.q} />
        </form>
        <div className="flex gap-2 flex-wrap">
          {STATUSES.map((s) => (
            <Link key={s} href={s ? `/tickets?status=${s}` : "/tickets"}>
              <Badge
                variant={params.status === s || (!params.status && s === "") ? "default" : "outline"}
                className="cursor-pointer"
              >
                {s || "All"}
              </Badge>
            </Link>
          ))}
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          {tickets.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-12">No tickets found.</p>
          ) : (
            <div className="divide-y">
              {tickets.map((t: TicketRow) => {
                const slaStatus = getSlaStatus(t.slaDueAt, t.status);
                return (
                  <Link
                    key={t.id}
                    href={`/tickets/${t.id}`}
                    className="flex items-center gap-4 px-4 py-3 hover:bg-muted/50 transition-colors"
                  >
                    <span className="text-xs text-muted-foreground w-14 shrink-0">#{t.number}</span>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{t.title}</p>
                      <p className="text-xs text-muted-foreground">
                        {t.category?.name ?? "Uncategorized"} · {t.createdBy.name}
                        {t.assignedTo && ` → ${t.assignedTo.name}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {t.slaDueAt && (
                        <span
                          className={cn("w-2 h-2 rounded-full shrink-0", SLA_DOT[slaStatus])}
                          title={`SLA: ${slaStatus}`}
                        />
                      )}
                      <Badge variant={PRIORITY_COLOR[t.priority]} className="text-xs">{t.priority}</Badge>
                      <Badge variant={STATUS_COLOR[t.status]} className="text-xs">{t.status.replace("_", " ")}</Badge>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
