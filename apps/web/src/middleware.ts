import { NextResponse, type NextRequest } from "next/server";

// Quick check only. The API checks the login properly on every admin request.
export function middleware(req: NextRequest) {
  if (req.nextUrl.pathname === "/admin/login") return NextResponse.next();
  if (!req.cookies.get("lcc_admin")?.value) return NextResponse.redirect(new URL("/admin/login", req.url));
  return NextResponse.next();
}

export const config = { matcher: ["/admin/:path*"] };
