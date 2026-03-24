import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const userId = (session.user as any).id as string;

  const notifications = await prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return NextResponse.json(notifications);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const role = (session.user as any).role as string;
  if (role !== "IT_ADMIN" && role !== "MSP_SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const tenantId = (session.user as any).tenantId as string;

  const { userId, title, body, link } = await req.json();
  if (!userId || !title || !body) {
    return NextResponse.json({ error: "userId, title, and body are required" }, { status: 400 });
  }

  const notification = await prisma.notification.create({
    data: { tenantId, userId, title, body, link: link ?? null },
  });
  return NextResponse.json(notification, { status: 201 });
}
