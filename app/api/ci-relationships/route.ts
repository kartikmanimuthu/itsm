import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;

  const relationships = await prisma.ciRelationship.findMany({
    where: { tenantId },
    include: {
      source: { select: { id: true, name: true, type: true, status: true } },
      target: { select: { id: true, name: true, type: true, status: true } },
    },
  });
  return NextResponse.json(relationships);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;

  const body = await req.json();
  const { sourceAssetId, targetAssetId, relationshipType } = body;

  if (!sourceAssetId || !targetAssetId || !relationshipType) {
    return NextResponse.json({ error: "sourceAssetId, targetAssetId, and relationshipType required" }, { status: 400 });
  }

  // Verify both assets belong to tenant
  const [source, target] = await Promise.all([
    prisma.asset.findFirst({ where: { id: sourceAssetId, tenantId } }),
    prisma.asset.findFirst({ where: { id: targetAssetId, tenantId } }),
  ]);
  if (!source || !target) return NextResponse.json({ error: "Asset not found" }, { status: 404 });

  const rel = await prisma.ciRelationship.create({
    data: { tenantId, sourceAssetId, targetAssetId, relationshipType },
  });
  return NextResponse.json(rel, { status: 201 });
}

export async function DELETE(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = (session.user as any).tenantId as string;

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "ID required" }, { status: 400 });

  await prisma.ciRelationship.deleteMany({ where: { id, tenantId } });
  return NextResponse.json({ success: true });
}
