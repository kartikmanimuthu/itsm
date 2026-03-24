import NextAuth from "next-auth";
import { authConfig } from "./auth.config";
import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const { auth } = NextAuth(authConfig);

function extractTenantSlug(request: NextRequest): string | null {
  const host = request.headers.get("host") ?? "";
  // Support patterns: acme.localhost:3000, acme.example.com
  const hostname = host.split(":")[0];
  const parts = hostname.split(".");

  // localhost → no subdomain
  if (hostname === "localhost") return null;
  // acme.localhost → slug is "acme"
  if (parts.length === 2 && parts[1] === "localhost") return parts[0];
  // acme.example.com → slug is "acme"
  if (parts.length >= 3) return parts[0];

  return null;
}

export default auth((req) => {
  const tenantSlug = extractTenantSlug(req);

  // Store tenant slug in header for downstream use
  const response = NextResponse.next();
  if (tenantSlug) {
    response.headers.set("x-tenant-slug", tenantSlug);
  }

  // Also set via request headers so API routes / server components can read it
  if (tenantSlug) {
    req.headers.set("x-tenant-slug", tenantSlug);
  }

  return response;
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
