import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isSameOriginMutation } from "@/lib/csrf";

const UNSAFE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * Next.js 16 proxy convention (formerly middleware). Runs on the Node.js
 * runtime and guards every state-changing API request against CSRF.
 */
export function proxy(req: NextRequest) {
  if (
    req.nextUrl.pathname.startsWith("/api/") &&
    UNSAFE_METHODS.has(req.method.toUpperCase())
  ) {
    if (!isSameOriginMutation(req)) {
      return NextResponse.json(
        { error: "Cross-origin state-changing request rejected (CSRF check)." },
        { status: 403 }
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/api/:path*"],
};
