import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { NextResponse } from "next/server";
import { Role } from "@/app/generated/prisma";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { tenantId, id: userId, role } = session.user as any;
  const { id } = await params;

  if (!hasPermission(role as Role, "tickets:merge")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { targetTicketId } = body;

  if (!targetTicketId) {
    return NextResponse.json({ error: "targetTicketId required" }, { status: 400 });
  }

  if (id === targetTicketId) {
    return NextResponse.json({ error: "Cannot merge ticket into itself" }, { status: 400 });
  }

  const [source, target] = await Promise.all([
    prisma.ticket.findFirst({ where: { id, tenantId }, include: { comments: true, activities: true } }),
    prisma.ticket.findFirst({ where: { id: targetTicketId, tenantId } }),
  ]);

  if (!source || !target) {
    return NextResponse.json({ error: "Ticket not found" }, { status: 404 });
  }

  if (source.status === "CLOSED") {
    return NextResponse.json({ error: "Cannot merge a closed ticket" }, { status: 400 });
  }

  // Merge: close source, link to target, copy comments
  await prisma.$transaction(async (tx) => {
    // Mark source as merged and closed
    await tx.ticket.update({
      where: { id },
      data: { status: "CLOSED", mergedIntoId: targetTicketId, closedAt: new Date() },
    });

    // Copy comments from source to target
    for (const comment of source.comments) {
      await tx.comment.create({
        data: {
          ticketId: targetTicketId,
          authorId: comment.authorId,
          body: `[Merged from #${source.number}] ${comment.body}`,
          internal: comment.internal,
        },
      });
    }

    // Log activity on both tickets
    await tx.activity.create({
      data: { ticketId: id, actorId: userId, action: "merged", meta: { mergedInto: target.number } },
    });
    await tx.activity.create({
      data: { ticketId: targetTicketId, actorId: userId, action: "merge_received", meta: { mergedFrom: source.number } },
    });
  });

  return NextResponse.json({ success: true, mergedInto: targetTicketId });
}
