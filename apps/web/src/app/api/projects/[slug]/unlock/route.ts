import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAppContainer } from "@/shared/container";
import { mapErrorToHttpResponse } from "@/shared/errors/error-mapper";
import { parseJsonBody } from "@/shared/http/parse-body";
import {
  attachSecureCookie,
  buildUnlockCookieName,
  readSessionToken,
  readUnlockToken
} from "@/shared/security/cookies";
import { unlockProjectSchema } from "@/slices/projects/projects.schema";

interface RouteParams {
  params: Promise<{ slug: string }>;
}

export async function GET(request: NextRequest, context: RouteParams) {
  try {
    const { slug } = await context.params;
    const { authService, projectAccessService, projectUnlockGuardService } = getAppContainer();
    const actor = await authService.resolveSessionUser(readSessionToken(request));
    const access = await projectAccessService.requireProjectAccess(actor, slug);
    const status = await projectUnlockGuardService.getUnlockStatus(
      actor,
      slug,
      readUnlockToken(request, access.project.id)
    );
    return NextResponse.json(status);
  } catch (error) {
    return mapErrorToHttpResponse(error);
  }
}

export async function POST(request: NextRequest, context: RouteParams) {
  try {
    const { slug } = await context.params;
    const { authService, projectUnlockService } = getAppContainer();
    const actor = await authService.resolveSessionUser(readSessionToken(request));
    const input = await parseJsonBody(request, unlockProjectSchema);
    const issued = await projectUnlockService.unlockProject(actor, slug, input.password);
    const response = NextResponse.json({
      unlocked: true,
      projectId: issued.projectId,
      expiresAt: issued.expiresAt.toISOString()
    });
    attachSecureCookie(
      response,
      buildUnlockCookieName(issued.projectId),
      issued.unlockToken,
      issued.expiresAt
    );
    return response;
  } catch (error) {
    return mapErrorToHttpResponse(error);
  }
}
