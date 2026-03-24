import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { NextResponse } from "next/server";
import { Role } from "@/app/generated/prisma";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;

  const holidays = await prisma.holidayCalendar.findMany({
    where: { tenantId },
    orderBy: { date: "asc" },
  });
  return NextResponse.json(holidays);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { tenantId, role } = session.user as any;

  if (!hasPermission(role as Role, "sla:manage")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { date, name } = body;
  if (!date || !name) return NextResponse.json({ error: "Date and name required" }, { status: 400 });

  const holiday = await prisma.holidayCalendar.create({
    data: { tenantId, date: new Date(date), name },
  });
  return NextResponse.json(holiday, { status: 201 });
}

export async function DELETE(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { tenantId, role } = session.user as any;

  if (!hasPermission(role as Role, "sla:manage")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

  await prisma.holidayCalendar.deleteMany({ where: { id, tenantId } });
  return NextResponse.json({ success: true });
}
