import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;

  const problems = await prisma.problem.findMany({
    where: { tenantId },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      owner: { select: { name: true, email: true } },
      category: { select: { name: true } },
      _count: { select: { tickets: true } },
    },
  });
  return NextResponse.json(problems);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;

  const body = await req.json();
  const { title, description, status, impact, categoryId, isKnownError, expiryDate, ownerId, ticketIds } = body;

  if (!title) return NextResponse.json({ error: "Title required" }, { status: 400 });

  const problem = await prisma.problem.create({
    data: {
      tenantId,
      title,
      description: description ?? "",
      status: status ?? "OPEN",
      impact: impact ?? "MEDIUM",
      categoryId: categoryId ?? null,
      isKnownError: isKnownError ?? false,
      expiryDate: expiryDate ? new Date(expiryDate) : null,
      ownerId: ownerId ?? null,
    },
  });

  // Link tickets to this problem
  if (ticketIds?.length) {
    await prisma.ticket.updateMany({
      where: { id: { in: ticketIds }, tenantId },
      data: { problemId: problem.id },
    });
  }

  return NextResponse.json(problem, { status: 201 });
}
