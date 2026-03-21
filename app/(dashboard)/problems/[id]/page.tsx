import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import { ProblemDetailClient } from "@/components/problem-detail-client";

export default async function ProblemDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  const tenantId = (session?.user as any)?.tenantId as string;
  const { id } = await params;

  const problem = await prisma.problem.findFirst({ where: { id, tenantId } });
  if (!problem) notFound();

  return (
    <ProblemDetailClient
      problem={{
        id: problem.id,
        title: problem.title,
        status: problem.status,
        description: problem.description,
        rootCause: problem.rootCause,
        workaround: problem.workaround,
        isKnownError: problem.isKnownError,
        createdAt: problem.createdAt.toISOString(),
      }}
    />
  );
}
