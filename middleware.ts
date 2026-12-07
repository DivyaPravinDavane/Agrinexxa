import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const REF_COOKIE = "agrinexxa_ref";

export function middleware(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const refCode = searchParams.get("ref")?.trim();

  const response = NextResponse.next();

  // PRD AUTH-03: Capture ?ref=CODE into a 30-day cookie (first-touch or explicit override if none set)
  if (refCode && /^[A-Za-z0-9_-]{3,32}$/.test(refCode)) {
    const existing = request.cookies.get(REF_COOKIE)?.value;
    if (!existing) {
      response.cookies.set(REF_COOKIE, refCode.toUpperCase(), {
        maxAge: 60 * 60 * 24 * 30, // 30 days
        path: "/",
        sameSite: "lax",
      });
    }
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|images/).*)"],
};
