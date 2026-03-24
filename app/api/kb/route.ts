import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;

  const articles = await prisma.kbArticle.findMany({
    where: { tenantId },
    orderBy: { updatedAt: "desc" },
    take: 100,
    include: { author: { select: { name: true } } },
  });
  return NextResponse.json(articles);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;
  const userId = (session.user as any).id as string;

  const body = await req.json();
  const { title, body: articleBody, status, tags, categoryId, nextReviewAt } = body;

  if (!title || !articleBody) {
    return NextResponse.json({ error: "Title and body required" }, { status: 400 });
  }

  const article = await prisma.kbArticle.create({
    data: {
      tenantId,
      title,
      body: articleBody,
      status: status ?? "DRAFT",
      authorId: userId,
      tags: tags ?? [],
      categoryId: categoryId ?? null,
      nextReviewAt: nextReviewAt ? new Date(nextReviewAt) : null,
    },
  });

  // Create initial version
  await prisma.kbArticleVersion.create({
    data: { articleId: article.id, title, body: articleBody, version: 1 },
  });

  return NextResponse.json(article, { status: 201 });
}
