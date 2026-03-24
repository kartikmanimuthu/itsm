import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;

  const categories = await prisma.category.findMany({
    where: { tenantId },
    orderBy: { name: "asc" },
  });

  return NextResponse.json(categories);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;
  const role = (session.user as any).role;

  if (!["MSP_SUPER_ADMIN", "IT_ADMIN"].includes(role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { name, parentId } = await req.json();
  if (!name) return NextResponse.json({ error: "name is required" }, { status: 400 });

  const category = await prisma.category.create({
    data: { tenantId, name, parentId: parentId ?? null },
  });

  return NextResponse.json(category, { status: 201 });
}
