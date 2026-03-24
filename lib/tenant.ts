import { headers } from "next/headers";

/**
 * Get the tenant slug from the request headers (set by middleware).
 */
export async function getTenantSlug(): Promise<string | null> {
  const h = await headers();
  return h.get("x-tenant-slug");
}
