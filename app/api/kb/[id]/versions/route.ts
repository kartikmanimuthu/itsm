import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

// GET /api/kb/[id]/versions - List version history for an article
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;
  const { id } = await params;

  const article = await prisma.kbArticle.findFirst({ where: { id, tenantId } });
  if (!article) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const versions = await prisma.kbArticleVersion.findMany({
    where: { articleId: id },
    orderBy: { version: "desc" },
  });

  return NextResponse.json(versions);
}
