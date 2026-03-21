import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;
  const { id } = await params;

  const change = await prisma.changeRequest.findFirst({
    where: { id, tenantId },
    include: {
      requestedBy: { select: { name: true, email: true } },
      approvals: {
        include: { approver: { select: { name: true, email: true } } },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  if (!change) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(change);
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;
  const { id } = await params;

  const existing = await prisma.changeRequest.findFirst({ where: { id, tenantId } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json();
  const allowed = [
    "title", "type", "status", "description", "riskAssessment",
    "impactAnalysis", "rollbackPlan", "implementationPlan",
    "scheduledStart", "scheduledEnd",
  ];
  const data: Record<string, unknown> = {};
  for (const key of allowed) {
    if (key in body) {
      if ((key === "scheduledStart" || key === "scheduledEnd") && body[key]) {
        data[key] = new Date(body[key]);
      } else {
        data[key] = body[key];
      }
    }
  }

  // PIR fields stored in description as JSON appendix
  if ("outcome" in body || "pirNotes" in body) {
    const currentDesc = existing.description || "";
    let pirData: Record<string, string> = {};
    const pirMarker = "\n---PIR---\n";
    if (currentDesc.includes(pirMarker)) {
      try {
        pirData = JSON.parse(currentDesc.split(pirMarker)[1]);
      } catch { /* ignore */ }
    }
    if ("outcome" in body) pirData.outcome = body.outcome;
    if ("pirNotes" in body) pirData.pirNotes = body.pirNotes;
    const baseDesc = currentDesc.includes(pirMarker) ? currentDesc.split(pirMarker)[0] : currentDesc;
    data.description = baseDesc + pirMarker + JSON.stringify(pirData);
  }

  const change = await prisma.changeRequest.update({ where: { id }, data });
  return NextResponse.json(change);
}
