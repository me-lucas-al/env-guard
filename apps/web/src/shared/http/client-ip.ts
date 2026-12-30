import type { NextRequest } from "next/server";
import { getTrustedProxyHops, isTrustProxyEnabled } from "@/shared/lib/env-config";

export function resolveClientIpFromHeaders(
  headers: Headers,
  trustProxy: boolean,
  trustedHops: number
): string {
  if (!trustProxy) {
    return "direct";
  }

  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const hops = forwarded
      .split(",")
      .map((entry) => entry.trim())
      .filter((entry) => entry.length > 0);
    if (hops.length > 0) {
      const targetIndex = Math.max(0, hops.length - Math.max(1, trustedHops));
      const resolved = hops[targetIndex];
      if (resolved) {
        return resolved;
      }
    }
  }

  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }

  return "direct";
}

export function extractClientIp(request: NextRequest): string {
  return resolveClientIpFromHeaders(request.headers, isTrustProxyEnabled(), getTrustedProxyHops());
}
