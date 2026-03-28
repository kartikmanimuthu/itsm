import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

// GET /api/tickets/duplicates?title=... - Find potential duplicate tickets using pg_trgm similarity
export async function GET(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;

  const { searchParams } = new URL(req.url);
  const title = searchParams.get("title") ?? "";

  if (title.length < 3) {
    return NextResponse.json([]);
  }

  // Use pg_trgm similarity for fuzzy matching (threshold 0.4)
  const duplicates = await prisma.$queryRaw<
    { id: string; number: number; title: string; status: string; priority: string; createdAt: Date }[]
  >`
    SELECT id, number, title, status, priority, "createdAt"
    FROM "Ticket"
    WHERE "tenantId" = ${tenantId}
      AND status NOT IN ('CLOSED', 'RESOLVED')
      AND similarity(title, ${title}) >= 0.4
    ORDER BY similarity(title, ${title}) DESC
    LIMIT 5
  `;

  return NextResponse.json(duplicates);
}
