import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { NextResponse } from "next/server";
import { Role } from "@/app/generated/prisma";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { tenantId, role } = session.user as any;
  const { id } = await params;

  if (!hasPermission(role as Role, "users:update")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const user = await prisma.user.findFirst({ where: { id, tenantId } });
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json();
  const data: Record<string, unknown> = {};
  if ("name" in body) data.name = body.name;
  if ("role" in body) data.role = body.role;
  if ("active" in body) data.active = body.active;

  const updated = await prisma.user.update({ where: { id }, data });
  return NextResponse.json({ id: updated.id, name: updated.name, email: updated.email, role: updated.role, active: updated.active });
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { tenantId, role, id: currentUserId } = session.user as any;
  const { id } = await params;

  if (!hasPermission(role as Role, "users:delete")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (id === currentUserId) {
    return NextResponse.json({ error: "Cannot delete yourself" }, { status: 400 });
  }

  const user = await prisma.user.findFirst({ where: { id, tenantId } });
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await prisma.user.update({ where: { id }, data: { active: false } });
  return NextResponse.json({ success: true });
}
