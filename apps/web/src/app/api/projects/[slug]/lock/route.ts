import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAppContainer } from "@/shared/container";
import { mapErrorToHttpResponse } from "@/shared/errors/error-mapper";
import {
  buildUnlockCookieName,
  clearSecureCookie,
  readSessionToken
} from "@/shared/security/cookies";

interface RouteParams {
  params: Promise<{ slug: string }>;
}

export async function POST(request: NextRequest, context: RouteParams) {
  try {
    const { slug } = await context.params;
    const { authService, projectUnlockService } = getAppContainer();
    const actor = await authService.resolveSessionUser(readSessionToken(request));
    const projectId = await projectUnlockService.lockProject(actor, slug);
    const response = NextResponse.json({ unlocked: false });
    clearSecureCookie(response, buildUnlockCookieName(projectId));
    return response;
  } catch (error) {
    return mapErrorToHttpResponse(error);
  }
}
