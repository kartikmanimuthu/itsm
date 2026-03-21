import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { buttonVariants } from "@/components/ui/button";
import Link from "next/link";
import { ArrowLeft, Clock, User, Tag } from "lucide-react";
import { TicketComments } from "@/components/ticket-comments";
import { SlaCountdown } from "@/components/sla-countdown";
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
      comments: { orderBy: { createdAt: "asc" } },
      activities: { orderBy: { createdAt: "desc" }, take: 10 },
    },
  });

  if (!ticket) notFound();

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
              <p className="text-sm whitespace-pre-wrap">{ticket.description || "No description provided."}</p>
            </CardContent>
          </Card>
          <TicketComments ticketId={ticket.id} comments={ticket.comments as Comment[]} />
        </div>

        <div className="space-y-4">
          <Card>
            <CardContent className="pt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Status</span>
                <Badge variant={STATUS_COLOR[ticket.status]}>{ticket.status.replace("_", " ")}</Badge>
              </div>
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
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
