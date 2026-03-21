import { prisma } from "@/lib/prisma";
import type { Tenant } from "@/app/generated/prisma";

export async function getTenantBySlug(slug: string): Promise<Tenant | null> {
  return prisma.tenant.findUnique({ where: { slug, active: true } });
}

export async function getTenantFromHost(host: string): Promise<Tenant | null> {
  // e.g. acme.itsm.app → slug = "acme"
  const slug = host.split(".")[0];
  return getTenantBySlug(slug);
}
