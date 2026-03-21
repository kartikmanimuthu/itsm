import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;

  const article = await prisma.kbArticle.update({
    where: { id },
    data: { viewCount: { increment: 1 } },
  });

  return NextResponse.json({ viewCount: article.viewCount });
}
