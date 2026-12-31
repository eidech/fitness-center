import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/lib/auth.config";

const { auth } = NextAuth(authConfig);

const PUBLIC_PATHS = ["/signin", "/api/health", "/manifest.webmanifest"];
const BEARER_AUTH_PREFIXES = ["/api/mcp", "/api/integrations/apple-health"];

export default auth((req) => {
  const { pathname } = req.nextUrl;

  // Always allow Auth.js OAuth callbacks and explicit public paths
  if (
    pathname.startsWith("/api/auth") ||
    PUBLIC_PATHS.includes(pathname) ||
    BEARER_AUTH_PREFIXES.some((prefix) => pathname.startsWith(prefix))
  ) {
    return NextResponse.next();
  }

  // Require valid Google OAuth session for everything else
  if (!req.auth?.user) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const forwardedHost = req.headers.get("x-forwarded-host");
    const forwardedProto = req.headers.get("x-forwarded-proto") ?? "https";
    const externalOrigin =
      process.env.AUTH_URL ||
      process.env.NEXT_PUBLIC_APP_URL ||
      (forwardedHost ? `${forwardedProto}://${forwardedHost}` : req.nextUrl.origin);
    const signInUrl = new URL("/signin", externalOrigin);
    signInUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(signInUrl);
  }

  return NextResponse.next();
});

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
