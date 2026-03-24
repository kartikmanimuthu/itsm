import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import crypto from "crypto";

export async function GET(req: Request) {
  // API key auth for external access
  const apiKey = req.headers.get("x-api-key");
  if (!apiKey) {
    // Fall back to session auth
    const session = await auth();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    const tenantId = (session.user as any).tenantId as string;

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status");
    const priority = searchParams.get("priority");
    const limit = parseInt(searchParams.get("limit") ?? "50");

    const tickets = await prisma.ticket.findMany({
      where: {
        tenantId,
        ...(status ? { status: status as any } : {}),
        ...(priority ? { priority: priority as any } : {}),
      },
      orderBy: { createdAt: "desc" },
      take: Math.min(limit, 200),
      include: {
        assignedTo: { select: { name: true, email: true } },
        createdBy: { select: { name: true, email: true } },
        category: { select: { name: true } },
      },
    });
    return NextResponse.json({ data: tickets, total: tickets.length });
  }

  // API key auth
  const key = await prisma.apiKey.findUnique({ where: { key: apiKey } });
  if (!key || !key.active) return NextResponse.json({ error: "Invalid API key" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const priority = searchParams.get("priority");
  const limit = parseInt(searchParams.get("limit") ?? "50");

  const tickets = await prisma.ticket.findMany({
    where: {
      tenantId: key.tenantId,
      ...(status ? { status: status as any } : {}),
      ...(priority ? { priority: priority as any } : {}),
    },
    orderBy: { createdAt: "desc" },
    take: Math.min(limit, 200),
    include: {
      assignedTo: { select: { name: true, email: true } },
      createdBy: { select: { name: true, email: true } },
      category: { select: { name: true } },
    },
  });
  return NextResponse.json({ data: tickets, total: tickets.length });
}

export async function POST(req: Request) {
  const apiKey = req.headers.get("x-api-key");
  if (!apiKey) return NextResponse.json({ error: "API key required" }, { status: 401 });

  const key = await prisma.apiKey.findUnique({ where: { key: apiKey } });
  if (!key || !key.active) return NextResponse.json({ error: "Invalid API key" }, { status: 401 });

  const body = await req.json();
  const { title, description, priority, impact, urgency, categoryId } = body;
  if (!title) return NextResponse.json({ error: "Title required" }, { status: 400 });

  // Find a default user for API-created tickets
  const defaultUser = await prisma.user.findFirst({
    where: { tenantId: key.tenantId, role: "IT_ADMIN", active: true },
  });
  if (!defaultUser) return NextResponse.json({ error: "No admin user found" }, { status: 500 });

  const last = await prisma.ticket.findFirst({
    where: { tenantId: key.tenantId },
    orderBy: { number: "desc" },
    select: { number: true },
  });

  const ticket = await prisma.ticket.create({
    data: {
      tenantId: key.tenantId,
      number: (last?.number ?? 0) + 1,
      title,
      description: description ?? "",
      priority: priority ?? "MEDIUM",
      impact: impact ?? "MEDIUM",
      urgency: urgency ?? "MEDIUM",
      categoryId: categoryId ?? null,
      createdById: defaultUser.id,
    },
  });

  return NextResponse.json(ticket, { status: 201 });
}
