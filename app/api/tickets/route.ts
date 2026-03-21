import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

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
  const { title, description, priority, impact, urgency, categoryId, assignedToId, teamId } = body;

  if (!title) return NextResponse.json({ error: "Title required" }, { status: 400 });

  // Auto-increment ticket number per tenant
  const last = await prisma.ticket.findFirst({
    where: { tenantId },
    orderBy: { number: "desc" },
    select: { number: true },
  });
  const number = (last?.number ?? 0) + 1;

  const ticket = await prisma.ticket.create({
    data: {
      tenantId,
      number,
      title,
      description: description ?? "",
      priority: priority ?? "MEDIUM",
      impact: impact ?? "MEDIUM",
      urgency: urgency ?? "MEDIUM",
      categoryId: categoryId ?? null,
      assignedToId: assignedToId ?? null,
      teamId: teamId ?? null,
      createdById: userId,
    },
  });

  // Log activity
  await prisma.activity.create({
    data: { ticketId: ticket.id, actorId: userId, action: "created" },
  });

  return NextResponse.json(ticket, { status: 201 });
}
