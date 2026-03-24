import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;
  const userId = (session.user as any).id as string;
  const { id } = await params;

  const problem = await prisma.problem.findFirst({ where: { id, tenantId } });
  if (!problem) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (!problem.workaround) return NextResponse.json({ error: "No workaround to publish" }, { status: 400 });

  const article = await prisma.kbArticle.create({
    data: {
      tenantId,
      title: `Workaround: ${problem.title}`,
      body: `## Problem\n\n${problem.description}\n\n## Root Cause\n\n${problem.rootCause ?? "Under investigation"}\n\n## Workaround\n\n${problem.workaround}`,
      status: "PUBLISHED",
      authorId: userId,
      tags: ["workaround", "known-error"],
    },
  });

  return NextResponse.json(article, { status: 201 });
}
