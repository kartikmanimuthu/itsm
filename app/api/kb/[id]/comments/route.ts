import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

// GET /api/kb/[id]/comments - List comments for an article
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;
  const { id } = await params;

  const article = await prisma.kbArticle.findFirst({ where: { id, tenantId } });
  if (!article) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const comments = await prisma.kbComment.findMany({
    where: { articleId: id },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json(comments);
}

// POST /api/kb/[id]/comments - Add a comment to an article
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;
  const userId = (session.user as any).id as string;
  const { id } = await params;

  const article = await prisma.kbArticle.findFirst({ where: { id, tenantId } });
  if (!article) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { body } = await req.json();
  if (!body?.trim()) return NextResponse.json({ error: "body is required" }, { status: 400 });

  const comment = await prisma.kbComment.create({
    data: { articleId: id, authorId: userId, body },
  });

  return NextResponse.json(comment, { status: 201 });
}
