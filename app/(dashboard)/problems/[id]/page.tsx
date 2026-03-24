import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { ProblemDetailClient } from "@/components/problem-detail-client";

export default async function ProblemDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const tenantId = (session?.user as any)?.tenantId as string;
  const { id } = await params;

  const problem = await prisma.problem.findFirst({
    where: { id, tenantId },
    include: {
      owner: { select: { id: true, name: true, email: true } },
      category: { select: { id: true, name: true } },
      tickets: {
        select: { id: true, number: true, title: true, status: true, priority: true, createdAt: true },
        orderBy: { createdAt: "desc" },
      },
      attachments: { orderBy: { createdAt: "desc" } },
    },
  });
  if (!problem) notFound();

  return (
    <ProblemDetailClient
      problem={{
        id: problem.id,
        title: problem.title,
        status: problem.status,
        impact: problem.impact,
        description: problem.description,
        rootCause: problem.rootCause,
        workaround: problem.workaround,
        isKnownError: problem.isKnownError,
        expiryDate: problem.expiryDate?.toISOString() ?? null,
        createdAt: problem.createdAt.toISOString(),
        owner: problem.owner,
        tickets: problem.tickets.map((t) => ({
          ...t,
          createdAt: t.createdAt.toISOString(),
        })),
        attachments: problem.attachments.map((a) => ({
          id: a.id,
          filename: a.filename,
          url: a.url,
          size: a.size,
        })),
      }}
    />
  );
}
