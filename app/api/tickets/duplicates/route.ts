import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

// GET /api/tickets/duplicates?title=... - Find potential duplicate tickets
export async function GET(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;

  const { searchParams } = new URL(req.url);
  const title = searchParams.get("title") ?? "";

  if (title.length < 3) {
    return NextResponse.json([]);
  }

  // Split into words for fuzzy matching
  const words = title.split(/\s+/).filter((w) => w.length >= 3);
  if (words.length === 0) return NextResponse.json([]);

  // Search for tickets with similar titles (case-insensitive contains for each word)
  const duplicates = await prisma.ticket.findMany({
    where: {
      tenantId,
      status: { notIn: ["CLOSED", "RESOLVED"] },
      OR: words.map((word) => ({
        title: { contains: word, mode: "insensitive" as const },
      })),
    },
    select: {
      id: true,
      number: true,
      title: true,
      status: true,
      priority: true,
      createdAt: true,
    },
    orderBy: { createdAt: "desc" },
    take: 5,
  });

  return NextResponse.json(duplicates);
}
