import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as any).id as string;
  const tenantId = (session.user as any).tenantId as string;
  const { id: ticketId } = await params;

  const { body, internal } = await req.json();
  if (!body?.trim()) return NextResponse.json({ error: "Body required" }, { status: 400 });

  const comment = await prisma.comment.create({
    data: { ticketId, authorId: userId, body, internal: internal ?? false },
  });

  await prisma.activity.create({
    data: { ticketId, actorId: userId, action: internal ? "internal_note" : "replied" },
  });

  // @mention parsing: extract @username tokens and notify mentioned users
  const mentionMatches = body.match(/@([\w.-]+)/g);
  if (mentionMatches) {
    const usernames = mentionMatches.map((m: string) => m.slice(1));
    const mentionedUsers = await prisma.user.findMany({
      where: { tenantId, name: { in: usernames } },
      select: { id: true },
    });
    for (const user of mentionedUsers) {
      if (user.id !== userId) {
        await prisma.notification.create({
          data: {
            tenantId,
            userId: user.id,
            type: "TICKET_UPDATED",
            title: "You were mentioned in a ticket",
            body: body.slice(0, 100),
            link: `/tickets/${ticketId}`,
          },
        });
      }
    }
  }

  return NextResponse.json(comment, { status: 201 });
}
