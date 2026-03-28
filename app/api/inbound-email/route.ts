import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  const { from, subject, body, tenantSlug } = await req.json();

  if (!tenantSlug) return NextResponse.json({ error: "tenantSlug required" }, { status: 400 });
  if (!subject) return NextResponse.json({ error: "subject required" }, { status: 400 });

  const tenant = await prisma.tenant.findUnique({ where: { slug: tenantSlug, active: true } });
  if (!tenant) return NextResponse.json({ error: "Tenant not found" }, { status: 404 });

  const admin = await prisma.user.findFirst({ where: { tenantId: tenant.id, role: "IT_ADMIN" } });
  if (!admin) return NextResponse.json({ error: "No admin found" }, { status: 404 });

  // Email threading: check if subject is a reply to an existing ticket (Re: [Ticket #N])
  const threadMatch = String(subject).match(/\[Ticket #(\d+)\]/i);
  if (threadMatch) {
    const ticketNumber = parseInt(threadMatch[1]);
    const existing = await prisma.ticket.findFirst({
      where: { tenantId: tenant.id, number: ticketNumber },
    });
    if (existing) {
      const comment = await prisma.comment.create({
        data: {
          ticketId: existing.id,
          authorId: admin.id,
          body: `From: ${from ?? "unknown"}\n\n${body ?? ""}`,
          internal: false,
        },
      });
      return NextResponse.json({ ticketId: existing.id, number: existing.number, commentId: comment.id }, { status: 200 });
    }
  }

  const last = await prisma.ticket.findFirst({
    where: { tenantId: tenant.id },
    orderBy: { number: "desc" },
    select: { number: true },
  });
  const ticket = await prisma.ticket.create({
    data: {
      tenantId: tenant.id,
      number: (last?.number ?? 0) + 1,
      title: String(subject).slice(0, 200),
      description: `From: ${from ?? "unknown"}\n\n${body ?? ""}`,
      createdById: admin.id,
    },
  });
  return NextResponse.json({ ticketId: ticket.id, number: ticket.number }, { status: 201 });
}
