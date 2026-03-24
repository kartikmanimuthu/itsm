import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hasPermission } from "@/lib/permissions";
import { NextResponse } from "next/server";
import { Role } from "@/app/generated/prisma";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { tenantId, role } = session.user as any;

  if (!hasPermission(role as Role, "sla:manage")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const policies = await prisma.slaPolicy.findMany({
    where: { tenantId },
    orderBy: { priority: "asc" },
  });
  return NextResponse.json(policies);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { tenantId, role } = session.user as any;

  if (!hasPermission(role as Role, "sla:manage")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { name, priority, responseMinutes, resolutionMinutes, businessHoursOnly, escalationRules } = body;

  if (!name || !priority || !responseMinutes || !resolutionMinutes) {
    return NextResponse.json({ error: "name, priority, responseMinutes, resolutionMinutes required" }, { status: 400 });
  }

  const policy = await prisma.slaPolicy.create({
    data: {
      tenantId, name, priority,
      responseMinutes, resolutionMinutes,
      businessHoursOnly: businessHoursOnly ?? true,
      escalationRules: escalationRules ?? null,
    },
  });
  return NextResponse.json(policy, { status: 201 });
}
