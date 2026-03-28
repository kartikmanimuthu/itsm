import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { buttonVariants } from "@/lib/button-variants";
import Link from "next/link";
import { ArrowLeft, Clock, User, Tag, GitBranch } from "lucide-react";
import { TicketComments } from "@/components/ticket-comments";
import { SlaCountdown } from "@/components/sla-countdown";
import { TicketStatusForm } from "@/components/ticket-status-form";
import { cn } from "@/lib/utils";
import type { Comment } from "@/app/generated/prisma";

const PRIORITY_COLOR: Record<string, "destructive" | "secondary" | "outline" | "default"> = {
  CRITICAL: "destructive", HIGH: "destructive", MEDIUM: "secondary", LOW: "outline",
};
const STATUS_COLOR: Record<string, "destructive" | "secondary" | "outline" | "default"> = {
  OPEN: "secondary", IN_PROGRESS: "default", PENDING: "outline", RESOLVED: "secondary", CLOSED: "outline",
};

export default async function TicketDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const tenantId = (session?.user as any)?.tenantId as string;
  const { id } = await params;

  const ticket = await prisma.ticket.findFirst({
    where: { id, tenantId },
    include: {
      assignedTo: { select: { id: true, name: true, email: true } },
      createdBy: { select: { id: true, name: true, email: true } },
      category: { select: { name: true } },
      slaPolicy: { select: { name: true, resolutionMinutes: true } },
      parent: { select: { id: true, number: true, title: true } },
      children: { select: { id: true, number: true, title: true, status: true } },
      comments: { orderBy: { createdAt: "asc" } },
      activities: { orderBy: { createdAt: "desc" }, take: 10 },
    },
  });

  if (!ticket) notFound();

  // Fetch users for @mention autocomplete
  const users = await prisma.user.findMany({
    where: { tenantId, active: true },
    select: { id: true, name: true },
  });

  const isResumePending = ticket.status === "PENDING" && ticket.onHoldUntil && new Date() > new Date(ticket.onHoldUntil);

  return (
    <div className="max-w-4xl space-y-4">
      <div className="flex items-center gap-3">
        <Link href="/tickets" className={cn(buttonVariants({ variant: "ghost", size: "icon" }))}>
          <ArrowLeft className="w-4 h-4" />
        </Link>
        <div>
          <h1 className="text-xl font-bold">{ticket.title}</h1>
          <p className="text-sm text-muted-foreground">#{ticket.number}</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <div className="col-span-2 space-y-4">
          <Card>
            <CardHeader><CardTitle className="text-sm">Description</CardTitle></CardHeader>
            <CardContent>
              {ticket.description
                ? <div className="text-sm prose prose-sm max-w-none dark:prose-invert" dangerouslySetInnerHTML={{ __html: ticket.description }} />
                : <p className="text-sm text-muted-foreground">No description provided.</p>
              }
            </CardContent>
          </Card>

          {/* Parent ticket */}
          {ticket.parent && (
            <Card>
              <CardHeader><CardTitle className="text-sm flex items-center gap-2"><GitBranch className="w-3.5 h-3.5" />Parent Ticket</CardTitle></CardHeader>
              <CardContent>
                <Link href={`/tickets/${ticket.parent.id}`} className="text-sm hover:underline text-primary">
                  #{ticket.parent.number} — {ticket.parent.title}
                </Link>
              </CardContent>
            </Card>
          )}

          {/* Child tickets */}
          {ticket.children.length > 0 && (
            <Card>
              <CardHeader><CardTitle className="text-sm flex items-center gap-2"><GitBranch className="w-3.5 h-3.5" />Child Tickets ({ticket.children.length})</CardTitle></CardHeader>
              <CardContent className="space-y-1">
                {ticket.children.map((child) => (
                  <div key={child.id} className="flex items-center gap-2">
                    <Link href={`/tickets/${child.id}`} className="text-sm hover:underline text-primary flex-1">
                      #{child.number} — {child.title}
                    </Link>
                    <Badge variant={STATUS_COLOR[child.status]} className="text-xs">{child.status.replace("_", " ")}</Badge>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}

          <TicketComments ticketId={ticket.id} comments={ticket.comments as Comment[]} users={users} />
        </div>

        <div className="space-y-4">
          <Card>
            <CardContent className="pt-4 space-y-3 text-sm">
              <TicketStatusForm
                ticketId={ticket.id}
                currentStatus={ticket.status}
                onHoldUntil={ticket.onHoldUntil}
                onHoldReason={ticket.onHoldReason}
              />
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Priority</span>
                <Badge variant={PRIORITY_COLOR[ticket.priority]}>{ticket.priority}</Badge>
              </div>
              <Separator />
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Impact</span>
                <span>{ticket.impact}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Urgency</span>
                <span>{ticket.urgency}</span>
              </div>
              <Separator />
              <div className="flex items-center gap-2">
                <User className="w-3 h-3 text-muted-foreground" />
                <span className="text-muted-foreground">Assigned to</span>
              </div>
              <p className="font-medium">{ticket.assignedTo?.name ?? "Unassigned"}</p>
              <Separator />
              <div className="flex items-center gap-2">
                <Tag className="w-3 h-3 text-muted-foreground" />
                <span className="text-muted-foreground">Category</span>
              </div>
              <p>{ticket.category?.name ?? "—"}</p>
              <Separator />
              <div className="flex items-center gap-2">
                <Clock className="w-3 h-3 text-muted-foreground" />
                <span className="text-muted-foreground">SLA</span>
              </div>
              <p>{ticket.slaPolicy?.name ?? "—"}</p>
              <SlaCountdown slaDueAt={ticket.slaDueAt ? new Date(ticket.slaDueAt) : null} status={ticket.status} />
              {ticket.slaBreached && (
                <Badge variant="destructive" className="text-xs">SLA Breached</Badge>
              )}
              {ticket.onHoldReason && (
                <>
                  <Separator />
                  <div>
                    <p className="text-xs text-muted-foreground">On-hold reason</p>
                    <p className="text-xs mt-0.5">{ticket.onHoldReason}</p>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

