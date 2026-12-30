import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAppContainer } from "@/shared/container";
import { mapErrorToHttpResponse } from "@/shared/errors/error-mapper";
import {
  clearSecureCookie,
  readSessionToken,
  SESSION_COOKIE_NAME
} from "@/shared/security/cookies";

export async function POST(request: NextRequest) {
  try {
    const { authService } = getAppContainer();
    await authService.logoutSession(readSessionToken(request));
    const response = NextResponse.json({ ok: true });
    clearSecureCookie(response, SESSION_COOKIE_NAME);
    return response;
  } catch (error) {
    return mapErrorToHttpResponse(error);
  }
}
