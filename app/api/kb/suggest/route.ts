import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") ?? "";

  if (!q.trim()) return NextResponse.json([]);

  const articles = await prisma.kbArticle.findMany({
    where: {
      tenantId,
      status: "PUBLISHED",
      OR: [
        { title: { contains: q, mode: "insensitive" } },
        { body: { contains: q, mode: "insensitive" } },
        { tags: { hasSome: q.toLowerCase().split(" ") } },
      ],
    },
    orderBy: [{ thumbsUp: "desc" }, { viewCount: "desc" }],
    take: 5,
    select: { id: true, title: true, tags: true, viewCount: true, thumbsUp: true },
  });

  return NextResponse.json(articles);
}
