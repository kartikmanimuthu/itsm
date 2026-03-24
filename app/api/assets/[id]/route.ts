import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;
  const { id } = await params;

  const asset = await prisma.asset.findFirst({
    where: { id, tenantId },
    include: {
      sourceRelations: { include: { target: { select: { id: true, name: true, type: true } } } },
      targetRelations: { include: { source: { select: { id: true, name: true, type: true } } } },
    },
  });
  if (!asset) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json(asset);
}

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;
  const { id } = await params;

  const existing = await prisma.asset.findFirst({ where: { id, tenantId } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = await req.json();
  const allowed = [
    "name", "type", "status", "serialNumber", "assignedToId", "location", "department",
    "purchaseDate", "warrantyEnd", "cost", "salvageValue", "depreciationMethod",
    "licenseType", "licenseTotalSeats", "licenseUsedSeats", "licenseExpiryDate", "meta",
  ];
  const data: Record<string, unknown> = {};
  for (const key of allowed) {
    if (key in body) {
      if (["purchaseDate", "warrantyEnd", "licenseExpiryDate"].includes(key) && body[key]) {
        data[key] = new Date(body[key]);
      } else {
        data[key] = body[key];
      }
    }
  }

  const asset = await prisma.asset.update({ where: { id }, data });
  return NextResponse.json(asset);
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;
  const { id } = await params;

  await prisma.asset.deleteMany({ where: { id, tenantId } });
  return NextResponse.json({ success: true });
}
