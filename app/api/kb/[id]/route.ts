import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;
  const { id } = await params;

  const existing = await prisma.kbArticle.findFirst({ where: { id, tenantId } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json();
  const allowed = ["title", "body", "status", "tags", "categoryId", "nextReviewAt"];
  const data: Record<string, unknown> = {};
  for (const key of allowed) {
    if (key in body) {
      data[key] = key === "nextReviewAt" && body[key] ? new Date(body[key]) : body[key];
    }
  }

  const article = await prisma.kbArticle.update({ where: { id }, data });

  // Save version if title or body changed
  if (body.title || body.body) {
    const lastVersion = await prisma.kbArticleVersion.findFirst({
      where: { articleId: id },
      orderBy: { version: "desc" },
    });
    await prisma.kbArticleVersion.create({
      data: {
        articleId: id,
        title: article.title,
        body: article.body,
        version: (lastVersion?.version ?? 0) + 1,
      },
    });
  }

  return NextResponse.json(article);
}
