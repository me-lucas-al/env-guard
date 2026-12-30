import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { isCsrfRequestAllowed } from "@/shared/security/csrf-guard";

function resolveExpectedOrigin(request: NextRequest): string {
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host = forwardedHost || request.headers.get("host")?.trim();
  const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const protocol = forwardedProto || request.nextUrl.protocol.replace(":", "");
  if (host) {
    return `${protocol}://${host}`;
  }
  return request.nextUrl.origin;
}

export function middleware(request: NextRequest) {
  const allowed = isCsrfRequestAllowed({
    method: request.method,
    pathname: request.nextUrl.pathname,
    expectedOrigin: resolveExpectedOrigin(request),
    originHeader: request.headers.get("origin"),
    secFetchSiteHeader: request.headers.get("sec-fetch-site")
  });

  if (!allowed) {
    return NextResponse.json(
      { error: { code: "FORBIDDEN", message: "Requisição cross-site bloqueada por segurança" } },
      { status: 403 }
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/api/:path*"]
};
