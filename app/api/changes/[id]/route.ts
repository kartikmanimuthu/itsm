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
      pir: true,
    },
  });
  if (!change) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(change);
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;
  const userId = (session.user as any).id as string;
  const { id } = await params;

  const existing = await prisma.changeRequest.findFirst({
    where: { id, tenantId },
    include: { approvals: true },
  });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json();

  // Handle approval vote
  if (body.approvalAction) {
    const approval = existing.approvals.find((a) => a.approverId === userId);
    if (!approval) {
      return NextResponse.json({ error: "You are not an approver for this change" }, { status: 403 });
    }

    await prisma.approval.update({
      where: { id: approval.id },
      data: {
        status: body.approvalAction === "approve" ? "APPROVED" : "REJECTED",
        comment: body.approvalComment ?? null,
        decidedAt: new Date(),
      },
    });

    // Check quorum after vote
    if (body.approvalAction === "approve") {
      await checkQuorumAndAutoApprove(id, tenantId);
    } else {
      // Any rejection moves to rejected
      await prisma.changeRequest.update({
        where: { id },
        data: { status: "DRAFT" },
      });
    }

    const updated = await prisma.changeRequest.findFirst({
      where: { id, tenantId },
      include: {
        requestedBy: { select: { name: true, email: true } },
        approvals: {
          include: { approver: { select: { name: true, email: true } } },
          orderBy: { createdAt: "asc" },
        },
        pir: true,
      },
    });
    return NextResponse.json(updated);
  }

  // Handle delegation
  if (body.delegateToId) {
    const approval = existing.approvals.find((a) => a.approverId === userId);
    if (!approval) {
      return NextResponse.json({ error: "You are not an approver" }, { status: 403 });
    }
    await prisma.approval.update({
      where: { id: approval.id },
      data: { delegatedToId: body.delegateToId },
    });
    // Create new approval for delegate
    await prisma.approval.create({
      data: { changeRequestId: id, approverId: body.delegateToId },
    });
    return NextResponse.json({ success: true });
  }

  // Regular field updates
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

  // When submitting for approval, set status
  if (body.status === "PENDING_APPROVAL" && existing.status === "DRAFT") {
    data.status = "PENDING_APPROVAL";
  }

  const change = await prisma.changeRequest.update({ where: { id }, data });
  return NextResponse.json(change);
}

/** Check if enough approvals meet quorum, then auto-approve the change */
async function checkQuorumAndAutoApprove(changeRequestId: string, tenantId: string) {
  const approvals = await prisma.approval.findMany({
    where: { changeRequestId },
  });

  const approvedCount = approvals.filter((a) => a.status === "APPROVED").length;

  // Find quorum from CAB teams
  const cabTeams = await prisma.team.findMany({
    where: { tenantId, isCAB: true },
    select: { quorum: true },
  });

  // Use the max quorum across CAB teams, default to 1
  const requiredQuorum = cabTeams.length > 0
    ? Math.max(...cabTeams.map((t) => t.quorum))
    : 1;

  if (approvedCount >= requiredQuorum) {
    await prisma.changeRequest.update({
      where: { id: changeRequestId },
      data: { status: "APPROVED" },
    });
  }
}
