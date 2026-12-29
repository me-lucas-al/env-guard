import type { NextRequest, NextResponse } from "next/server";

export const SESSION_COOKIE_NAME = "eg_session";

export function buildUnlockCookieName(projectId: string): string {
  return `eg_unlock_${projectId.replace(/[^a-zA-Z0-9]/g, "")}`;
}

export function readSessionToken(request: NextRequest): string | null {
  return request.cookies.get(SESSION_COOKIE_NAME)?.value ?? null;
}

export function readUnlockToken(request: NextRequest, projectId: string): string | null {
  return request.cookies.get(buildUnlockCookieName(projectId))?.value ?? null;
}

export function attachSecureCookie(
  response: NextResponse,
  name: string,
  value: string,
  expiresAt: Date
): void {
  response.cookies.set(name, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt
  });
}

export function clearSecureCookie(response: NextResponse, name: string): void {
  response.cookies.set(name, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0
  });
}
