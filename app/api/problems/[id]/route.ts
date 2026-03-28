import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;
  const { id } = await params;

  const problem = await prisma.problem.findFirst({
    where: { id, tenantId },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      category: { select: { id: true, name: true } },
      tickets: {
        select: { id: true, number: true, title: true, status: true, priority: true, createdAt: true },
        orderBy: { createdAt: "desc" },
      },
      attachments: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!problem) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // KEDB expiry notification — lazy check on fetch
  if (problem.isKnownError && problem.expiryDate && new Date(problem.expiryDate) < new Date() && problem.ownerId) {
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const existing = await prisma.notification.findFirst({
      where: {
        tenantId,
        userId: problem.ownerId,
        type: "KEDB_EXPIRY",
        link: `/problems/${id}`,
        createdAt: { gte: oneDayAgo },
      },
    });
    if (!existing) {
      await prisma.notification.create({
        data: {
          tenantId,
          userId: problem.ownerId,
          type: "KEDB_EXPIRY",
          title: "Known Error review required",
          body: `${problem.title} has passed its expiry date`,
          link: `/problems/${id}`,
        },
      });
    }
  }

  return NextResponse.json(problem);
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;
  const { id } = await params;

  const existing = await prisma.problem.findFirst({ where: { id, tenantId } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json();
  const allowed = ["title", "description", "status", "impact", "categoryId", "rootCause", "workaround", "isKnownError", "expiryDate", "ownerId"];
  const data: Record<string, unknown> = {};
  for (const key of allowed) {
    if (key in body) {
      data[key] = key === "expiryDate" && body[key] ? new Date(body[key]) : body[key];
    }
  }

  // Link/unlink tickets
  if (body.addTicketIds?.length) {
    await prisma.ticket.updateMany({
      where: { id: { in: body.addTicketIds }, tenantId },
      data: { problemId: id },
    });
  }
  if (body.removeTicketIds?.length) {
    await prisma.ticket.updateMany({
      where: { id: { in: body.removeTicketIds }, tenantId, problemId: id },
      data: { problemId: null },
    });
  }

  const problem = await prisma.problem.update({ where: { id }, data });
  return NextResponse.json(problem);
}
