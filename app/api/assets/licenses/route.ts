import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;

  const licenses = await prisma.asset.findMany({
    where: { tenantId, type: "SOFTWARE" },
    orderBy: { name: "asc" },
  });
  return NextResponse.json(licenses);
}
