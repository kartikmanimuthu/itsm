import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const secret = req.headers.get("x-webhook-secret");
  if (secret !== process.env.WEBHOOK_SECRET) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body = await req.json();
  const text = body.text ?? body.message ?? body.summary ?? "Webhook alert";
  const tenantSlug = req.headers.get("x-tenant-slug");
  if (!tenantSlug) return NextResponse.json({ error: "x-tenant-slug required" }, { status: 400 });

  const tenant = await prisma.tenant.findUnique({ where: { slug: tenantSlug, active: true } });
  if (!tenant) return NextResponse.json({ error: "Tenant not found" }, { status: 404 });

  const admin = await prisma.user.findFirst({ where: { tenantId: tenant.id, role: "IT_ADMIN" } });
  if (!admin) return NextResponse.json({ error: "No admin found" }, { status: 404 });

  const last = await prisma.ticket.findFirst({
    where: { tenantId: tenant.id },
    orderBy: { number: "desc" },
    select: { number: true },
  });
  const ticket = await prisma.ticket.create({
    data: {
      tenantId: tenant.id,
      number: (last?.number ?? 0) + 1,
      title: String(text).slice(0, 200),
      description: JSON.stringify(body),
      createdById: admin.id,
    },
  });
  return NextResponse.json({ ticketId: ticket.id, number: ticket.number }, { status: 201 });
}
