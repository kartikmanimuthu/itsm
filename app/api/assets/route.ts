import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;

  const assets = await prisma.asset.findMany({
    where: { tenantId },
    orderBy: { createdAt: "desc" },
    take: 200,
  });
  return NextResponse.json(assets);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;

  const body = await req.json();
  const {
    name, type, status, serialNumber, assignedToId, location, department,
    purchaseDate, warrantyEnd, cost, salvageValue, depreciationMethod,
    licenseType, licenseTotalSeats, licenseUsedSeats, licenseExpiryDate, meta,
  } = body;

  if (!name || !type) return NextResponse.json({ error: "Name and type required" }, { status: 400 });

  const asset = await prisma.asset.create({
    data: {
      tenantId, name, type,
      status: status ?? "IN_STOCK",
      serialNumber: serialNumber ?? null,
      assignedToId: assignedToId ?? null,
      location: location ?? null,
      department: department ?? null,
      purchaseDate: purchaseDate ? new Date(purchaseDate) : null,
      warrantyEnd: warrantyEnd ? new Date(warrantyEnd) : null,
      cost: cost ?? null,
      salvageValue: salvageValue ?? null,
      depreciationMethod: depreciationMethod ?? "STRAIGHT_LINE",
      licenseType: licenseType ?? null,
      licenseTotalSeats: licenseTotalSeats ?? null,
      licenseUsedSeats: licenseUsedSeats ?? null,
      licenseExpiryDate: licenseExpiryDate ? new Date(licenseExpiryDate) : null,
      meta: meta ?? null,
    },
  });

  return NextResponse.json(asset, { status: 201 });
}
