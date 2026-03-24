import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;
  const userId = (session.user as any).id as string;
  const { id } = await params;

  const ticket = await prisma.ticket.findFirst({
    where: { id, tenantId, status: { in: ["RESOLVED", "CLOSED"] } },
  });
  if (!ticket) return NextResponse.json({ error: "Ticket not found or not resolved" }, { status: 404 });

  const body = await req.json();
  const { rating, comment } = body;
  if (!rating || rating < 1 || rating > 5) {
    return NextResponse.json({ error: "Rating 1-5 required" }, { status: 400 });
  }

  const existing = await prisma.csatSurvey.findUnique({ where: { ticketId: id } });
  if (existing) return NextResponse.json({ error: "Survey already submitted" }, { status: 409 });

  const survey = await prisma.csatSurvey.create({
    data: { tenantId, ticketId: id, userId, rating, comment: comment ?? null },
  });
  return NextResponse.json(survey, { status: 201 });
}
