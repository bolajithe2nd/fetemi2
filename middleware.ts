import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";
import type { UserRole } from "@/generated/prisma/enums";

function isAdminRole(role: unknown): boolean {
  return role === "ADMIN";
}

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;

  if (pathname.startsWith("/api/auth")) {
    return NextResponse.next();
  }

  const secret = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET;
  if (!secret) {
    console.error("[middleware] AUTH_SECRET is not set");
    return NextResponse.json(
      { error: "Server misconfiguration" },
      { status: 500 },
    );
  }

  const token = await getToken({
    req: request,
    secret,
    secureCookie: process.env.VERCEL_ENV === "production",
  });

  const isLoggedIn = Boolean(token);
  const approved = Boolean(
    token && typeof token === "object" && "approved" in token && token.approved,
  );
  const role = (token?.role as UserRole | undefined) ?? "CREATOR";
  const mustChangePassword = Boolean(
    token &&
      typeof token === "object" &&
      "mustChangePassword" in token &&
      token.mustChangePassword,
  );

  if (pathname === "/login") {
    if (isLoggedIn && approved) {
      if (mustChangePassword) {
        return NextResponse.redirect(new URL("/change-password", request.url));
      }
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
    return NextResponse.next();
  }

  if (pathname === "/pending") {
    if (!isLoggedIn) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    if (approved) {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }
    return NextResponse.next();
  }

  if (!isLoggedIn) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (!approved) {
    return NextResponse.redirect(new URL("/pending", request.url));
  }

  if (mustChangePassword && pathname !== "/change-password") {
    if (
      pathname.startsWith("/api/") &&
      !pathname.startsWith("/api/user/password")
    ) {
      return NextResponse.json(
        { error: "Password change required" },
        { status: 403 },
      );
    }
    if (!pathname.startsWith("/api")) {
      return NextResponse.redirect(new URL("/change-password", request.url));
    }
  }

  if (!mustChangePassword && pathname === "/change-password") {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  const adminOnlyPath =
    pathname.startsWith("/review") ||
    pathname.startsWith("/members") ||
    pathname.startsWith("/api/admin");

  if (adminOnlyPath && !isAdminRole(role)) {
    if (pathname.startsWith("/api")) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api/auth|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
