import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;

  const windows = await prisma.freezeWindow.findMany({
    where: { tenantId },
    orderBy: { startDate: "asc" },
  });
  return NextResponse.json(windows);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;
  const role = (session.user as any).role;

  if (!["MSP_SUPER_ADMIN", "IT_ADMIN", "CHANGE_MANAGER"].includes(role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { name, startDate, endDate, reason } = await req.json();
  if (!name || !startDate || !endDate) {
    return NextResponse.json({ error: "name, startDate, endDate required" }, { status: 400 });
  }

  const window = await prisma.freezeWindow.create({
    data: {
      tenantId,
      name,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      reason: reason ?? null,
    },
  });

  return NextResponse.json(window, { status: 201 });
}

export async function DELETE(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;
  const role = (session.user as any).role;

  if (!["MSP_SUPER_ADMIN", "IT_ADMIN", "CHANGE_MANAGER"].includes(role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });

  const existing = await prisma.freezeWindow.findFirst({ where: { id, tenantId } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.freezeWindow.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
