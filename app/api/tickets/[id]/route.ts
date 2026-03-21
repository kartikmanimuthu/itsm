import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;
  const { id } = await params;

  const ticket = await prisma.ticket.findFirst({
    where: { id, tenantId },
    include: {
      assignedTo: { select: { name: true, email: true } },
      createdBy: { select: { name: true, email: true } },
      category: { select: { name: true } },
      comments: { orderBy: { createdAt: "asc" } },
      activities: { orderBy: { createdAt: "desc" }, take: 20 },
    },
  });
  if (!ticket) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(ticket);
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;
  const userId = (session.user as any).id as string;
  const { id } = await params;

  const body = await req.json();
  const allowed = ["status", "priority", "assignedToId", "teamId", "categoryId", "slaPolicyId", "onHoldUntil"];
  const data: Record<string, unknown> = {};
  for (const key of allowed) {
    if (key in body) data[key] = body[key];
  }
  if (body.status === "CLOSED") data.closedAt = new Date();

  const ticket = await prisma.ticket.findFirst({
    where: { id, tenantId },
    include: { slaPolicy: true },
  });
  if (!ticket) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // SLA breach check on status change
  if (body.status && ticket.slaDueAt && !["RESOLVED", "CLOSED"].includes(body.status)) {
    if (new Date() > new Date(ticket.slaDueAt) && !ticket.slaBreached) {
      data.slaBreached = true;
    }
  }

  const updated = await prisma.ticket.update({ where: { id }, data });

  await prisma.activity.create({
    data: { ticketId: id, actorId: userId, action: "updated", meta: data as any },
  });

  return NextResponse.json(updated);
}
