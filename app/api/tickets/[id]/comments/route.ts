import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as any).id as string;
  const { id: ticketId } = await params;

  const { body, internal } = await req.json();
  if (!body?.trim()) return NextResponse.json({ error: "Body required" }, { status: 400 });

  const comment = await prisma.comment.create({
    data: { ticketId, authorId: userId, body, internal: internal ?? false },
  });

  await prisma.activity.create({
    data: { ticketId, actorId: userId, action: internal ? "internal_note" : "replied" },
  });

  return NextResponse.json(comment, { status: 201 });
}
