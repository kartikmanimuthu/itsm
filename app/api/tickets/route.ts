import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import { calculatePriority } from "@/lib/priority-matrix";
import { autoAssignTicket } from "@/lib/auto-assign";
import { calculateSlaDueAt } from "@/lib/sla";
import type { Impact, Urgency } from "@/app/generated/prisma";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;

  const tickets = await prisma.ticket.findMany({
    where: { tenantId },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      assignedTo: { select: { name: true } },
      createdBy: { select: { name: true } },
      category: { select: { name: true } },
    },
  });
  return NextResponse.json(tickets);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;
  const userId = (session.user as any).id as string;

  const body = await req.json();
  const { title, description, impact, urgency, categoryId, assignedToId, teamId, cc } = body;

  if (!title) return NextResponse.json({ error: "Title required" }, { status: 400 });

  // Auto-calculate priority from Impact × Urgency
  const impactVal: Impact = impact ?? "MEDIUM";
  const urgencyVal: Urgency = urgency ?? "MEDIUM";
  const priority = calculatePriority(impactVal, urgencyVal);

  // Auto-assign if no explicit assignment
  let finalAssignedToId = assignedToId ?? null;
  let finalTeamId = teamId ?? null;
  if (!finalAssignedToId) {
    const assignment = await autoAssignTicket(tenantId, categoryId ?? null);
    finalAssignedToId = assignment.assignedToId;
    finalTeamId = finalTeamId ?? assignment.teamId;
  }

  // Auto-increment ticket number per tenant
  const last = await prisma.ticket.findFirst({
    where: { tenantId },
    orderBy: { number: "desc" },
    select: { number: true },
  });
  const number = (last?.number ?? 0) + 1;

  // Find matching SLA policy
  const slaPolicy = await prisma.slaPolicy.findFirst({
    where: { tenantId, priority },
  });

  let slaDueAt: Date | undefined;
  if (slaPolicy) {
    // Fetch holidays for business-hours-aware SLA calculation
    const holidays = await prisma.holidayCalendar.findMany({
      where: { tenantId },
      select: { date: true },
    });
    slaDueAt = calculateSlaDueAt(
      new Date(),
      slaPolicy.resolutionMinutes,
      slaPolicy.businessHoursOnly,
      holidays.map((h) => new Date(h.date))
    );
  }

  const ticket = await prisma.ticket.create({
    data: {
      tenantId,
      number,
      title,
      description: description ?? "",
      priority,
      impact: impactVal,
      urgency: urgencyVal,
      categoryId: categoryId ?? null,
      assignedToId: finalAssignedToId,
      teamId: finalTeamId,
      createdById: userId,
      slaPolicyId: slaPolicy?.id ?? null,
      slaDueAt: slaDueAt ?? null,
      cc: cc ?? [],
    },
  });

  // Log activity
  await prisma.activity.create({
    data: { ticketId: ticket.id, actorId: userId, action: "created" },
  });

  // Create notification for assigned user
  if (finalAssignedToId) {
    await prisma.notification.create({
      data: {
        tenantId,
        userId: finalAssignedToId,
        type: "TICKET_ASSIGNED",
        title: `Ticket #${number} assigned to you`,
        body: title,
        link: `/tickets/${ticket.id}`,
      },
    });
  }

  return NextResponse.json(ticket, { status: 201 });
}
