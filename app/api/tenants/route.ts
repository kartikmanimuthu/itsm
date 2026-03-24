import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";

// POST /api/tenants - Create a new tenant with default data
export async function POST(req: Request) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const userRole = (session.user as any).role;
  // Only MSP_SUPER_ADMIN or IT_ADMIN can create tenants
  if (userRole !== "MSP_SUPER_ADMIN" && userRole !== "IT_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const body = await req.json();
  const { name, slug, plan, adminEmail, adminName, adminPassword } = body;

  if (!name || !slug) {
    return NextResponse.json({ error: "name and slug are required" }, { status: 400 });
  }

  // Validate slug format
  if (!/^[a-z0-9-]+$/.test(slug)) {
    return NextResponse.json(
      { error: "slug must be lowercase alphanumeric with hyphens only" },
      { status: 400 }
    );
  }

  // Check uniqueness
  const existing = await prisma.tenant.findUnique({ where: { slug } });
  if (existing) {
    return NextResponse.json({ error: "Tenant slug already exists" }, { status: 409 });
  }

  // Create tenant with defaults in a transaction
  const tenant = await prisma.$transaction(async (tx) => {
    const newTenant = await tx.tenant.create({
      data: { name, slug, plan: plan ?? "starter" },
    });

    // Default categories
    const defaultCategories = ["Hardware", "Software", "Network", "Access", "General"];
    for (const catName of defaultCategories) {
      await tx.category.create({
        data: { tenantId: newTenant.id, name: catName },
      });
    }

    // Default SLA policies
    const defaultSLAs = [
      { name: "Critical SLA", priority: "CRITICAL" as const, responseMinutes: 15, resolutionMinutes: 60 },
      { name: "High SLA", priority: "HIGH" as const, responseMinutes: 60, resolutionMinutes: 240 },
      { name: "Medium SLA", priority: "MEDIUM" as const, responseMinutes: 240, resolutionMinutes: 480 },
      { name: "Low SLA", priority: "LOW" as const, responseMinutes: 480, resolutionMinutes: 1440 },
    ];
    for (const sla of defaultSLAs) {
      await tx.slaPolicy.create({
        data: { tenantId: newTenant.id, ...sla },
      });
    }

    // Create admin user if credentials provided
    if (adminEmail) {
      const passwordHash = adminPassword
        ? await bcrypt.hash(adminPassword, 10)
        : await bcrypt.hash("changeme123", 10);

      await tx.user.create({
        data: {
          tenantId: newTenant.id,
          email: adminEmail,
          name: adminName ?? "Admin",
          passwordHash,
          role: "IT_ADMIN",
        },
      });
    }

    return newTenant;
  });

  return NextResponse.json(tenant, { status: 201 });
}

// GET /api/tenants - List all tenants (MSP_SUPER_ADMIN only)
export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const userRole = (session.user as any).role;
  if (userRole !== "MSP_SUPER_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const tenants = await prisma.tenant.findMany({
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { users: true, tickets: true } } },
  });

  return NextResponse.json(tenants);
}
