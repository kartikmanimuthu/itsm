import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;

  const changes = await prisma.changeRequest.findMany({
    where: { tenantId },
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      requestedBy: { select: { name: true } },
      approvals: { select: { status: true } },
    },
  });
  return NextResponse.json(changes);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;
  const userId = (session.user as any).id as string;

  const body = await req.json();
  const { title, type, description, riskAssessment, impactAnalysis, rollbackPlan, implementationPlan, scheduledStart, scheduledEnd } = body;

  if (!title) return NextResponse.json({ error: "Title required" }, { status: 400 });

  const changeType = type ?? "STANDARD";

  // Standard changes auto-approve
  const autoApprove = changeType === "STANDARD";

  const change = await prisma.changeRequest.create({
    data: {
      tenantId,
      title,
      type: changeType,
      description: description ?? "",
      riskAssessment: riskAssessment ?? null,
      impactAnalysis: impactAnalysis ?? null,
      rollbackPlan: rollbackPlan ?? null,
      implementationPlan: implementationPlan ?? null,
      scheduledStart: scheduledStart ? new Date(scheduledStart) : null,
      scheduledEnd: scheduledEnd ? new Date(scheduledEnd) : null,
      requestedById: userId,
      status: autoApprove ? "APPROVED" : "DRAFT",
    },
  });

  // For non-standard changes, create approval requests from CAB team members
  if (!autoApprove) {
    const cabTeams = await prisma.team.findMany({
      where: { tenantId, isCAB: true },
      include: { members: { include: { user: true } } },
    });
    for (const team of cabTeams) {
      for (const member of team.members) {
        await prisma.approval.create({
          data: { changeRequestId: change.id, approverId: member.userId },
        });
      }
    }
  }

  return NextResponse.json(change, { status: 201 });
}
