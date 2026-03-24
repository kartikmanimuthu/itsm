import type { NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";

// Lightweight config — no Prisma adapter, safe for Edge Runtime (middleware)
export const authConfig: NextAuthConfig = {
  providers: [Credentials({})],
  pages: { signIn: "/login" },
  callbacks: {
    authorized({ auth, request: { nextUrl } }) {
      const isLoggedIn = !!auth?.user;
      const PUBLIC = ["/login", "/api/auth", "/api/webhooks", "/api/inbound-email"];
      if (PUBLIC.some((p) => nextUrl.pathname.startsWith(p))) return true;
      if (isLoggedIn) return true;
      return false;
    },
  },
};
