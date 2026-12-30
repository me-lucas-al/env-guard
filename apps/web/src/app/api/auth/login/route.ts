import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAppContainer } from "@/shared/container";
import { mapErrorToHttpResponse } from "@/shared/errors/error-mapper";
import { extractClientIp } from "@/shared/http/client-ip";
import { parseJsonBody } from "@/shared/http/parse-body";
import { attachSecureCookie, SESSION_COOKIE_NAME } from "@/shared/security/cookies";
import { loginSchema } from "@/slices/auth/auth.schema";

export async function POST(request: NextRequest) {
  try {
    const input = await parseJsonBody(request, loginSchema);
    const { authService } = getAppContainer();
    const session = await authService.authenticateUser(input, extractClientIp(request));
    const response = NextResponse.json({ user: session.user }, { status: 200 });
    attachSecureCookie(response, SESSION_COOKIE_NAME, session.sessionToken, session.expiresAt);
    return response;
  } catch (error) {
    return mapErrorToHttpResponse(error);
  }
}
