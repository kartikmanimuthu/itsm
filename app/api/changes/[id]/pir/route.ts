import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;
  const { id } = await params;

  const existing = await prisma.changeRequest.findFirst({ where: { id, tenantId } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { outcome, pirNotes } = await req.json();
  const pirMarker = "\n---PIR---\n";
  const baseDesc = existing.description.includes(pirMarker)
    ? existing.description.split(pirMarker)[0]
    : existing.description;

  const pirData: Record<string, string> = {};
  if (outcome) pirData.outcome = outcome;
  if (pirNotes) pirData.pirNotes = pirNotes;

  const change = await prisma.changeRequest.update({
    where: { id },
    data: { description: baseDesc + pirMarker + JSON.stringify(pirData) },
  });

  return NextResponse.json({ id: change.id, outcome, pirNotes }, { status: 201 });
}
