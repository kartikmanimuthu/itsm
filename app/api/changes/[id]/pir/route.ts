import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

// POST - Create PIR for a change request
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;
  const { id } = await params;

  const existing = await prisma.changeRequest.findFirst({ where: { id, tenantId } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { outcome, notes } = await req.json();
  if (!outcome || !["SUCCESSFUL", "PARTIAL", "FAILED"].includes(outcome)) {
    return NextResponse.json({ error: "outcome must be SUCCESSFUL, PARTIAL, or FAILED" }, { status: 400 });
  }

  // Upsert PIR
  const existingPir = await prisma.pir.findUnique({ where: { changeRequestId: id } });

  let pir;
  if (existingPir) {
    pir = await prisma.pir.update({
      where: { id: existingPir.id },
      data: {
        outcome,
        notes: notes ?? null,
        completedAt: new Date(),
      },
    });
  } else {
    pir = await prisma.pir.create({
      data: {
        tenantId,
        changeRequestId: id,
        outcome,
        notes: notes ?? null,
        completedAt: new Date(),
      },
    });
  }

  return NextResponse.json(pir, { status: existingPir ? 200 : 201 });
}

// GET - Get PIR for a change request
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;
  const { id } = await params;

  const pir = await prisma.pir.findFirst({
    where: { changeRequestId: id, tenantId },
  });

  if (!pir) return NextResponse.json({ error: "No PIR found" }, { status: 404 });
  return NextResponse.json(pir);
}
