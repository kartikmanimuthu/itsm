import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { NextResponse } from "next/server";
import { Role } from "@/app/generated/prisma";
import crypto from "crypto";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { tenantId, role } = session.user as any;

  if (!hasPermission(role as Role, "settings:read")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const keys = await prisma.apiKey.findMany({
    where: { tenantId },
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, key: true, active: true, createdAt: true },
  });
  // Mask keys for display
  const masked = keys.map((k) => ({
    ...k,
    key: k.key.slice(0, 8) + "..." + k.key.slice(-4),
  }));
  return NextResponse.json(masked);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { tenantId, role } = session.user as any;

  if (!hasPermission(role as Role, "settings:update")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { name } = body;
  if (!name) return NextResponse.json({ error: "Name required" }, { status: 400 });

  const key = `itsm_${crypto.randomBytes(32).toString("hex")}`;
  const apiKey = await prisma.apiKey.create({
    data: { tenantId, name, key },
  });

  // Return full key only on creation
  return NextResponse.json({ id: apiKey.id, name: apiKey.name, key, createdAt: apiKey.createdAt }, { status: 201 });
}
