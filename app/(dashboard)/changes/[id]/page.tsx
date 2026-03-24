import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { ChangeDetailClient } from "@/components/change-detail-client";

export default async function ChangeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const tenantId = (session?.user as any)?.tenantId as string;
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

  if (!change) notFound();

  return (
    <ChangeDetailClient
      change={{
        id: change.id,
        title: change.title,
        type: change.type,
        status: change.status,
        description: change.description,
        riskAssessment: change.riskAssessment,
        impactAnalysis: change.impactAnalysis,
        rollbackPlan: change.rollbackPlan,
        implementationPlan: change.implementationPlan,
        scheduledStart: change.scheduledStart?.toISOString() ?? null,
        scheduledEnd: change.scheduledEnd?.toISOString() ?? null,
        requestedBy: change.requestedBy,
        approvals: change.approvals.map((a) => ({
          id: a.id,
          status: a.status,
          comment: a.comment,
          approver: a.approver,
        })),
        createdAt: change.createdAt.toISOString(),
        pir: change.pir ? {
          id: change.pir.id,
          outcome: change.pir.outcome,
          notes: change.pir.notes,
          completedAt: change.pir.completedAt?.toISOString() ?? null,
        } : null,
      }}
    />
  );
}
