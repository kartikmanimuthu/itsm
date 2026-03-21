import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const { type } = await req.json();

  if (type !== "up" && type !== "down") {
    return NextResponse.json({ error: "Invalid type" }, { status: 400 });
  }

  const article = await prisma.kbArticle.update({
    where: { id },
    data: type === "up" ? { thumbsUp: { increment: 1 } } : { thumbsDown: { increment: 1 } },
  });

  return NextResponse.json({ thumbsUp: article.thumbsUp, thumbsDown: article.thumbsDown });
}
