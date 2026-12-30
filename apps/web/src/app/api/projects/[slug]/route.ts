import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAppContainer } from "@/shared/container";
import { mapErrorToHttpResponse } from "@/shared/errors/error-mapper";
import { parseJsonBody } from "@/shared/http/parse-body";
import { readSessionToken, readUnlockToken } from "@/shared/security/cookies";
import { updateProjectSchema } from "@/slices/projects/projects.schema";

interface RouteParams {
  params: Promise<{ slug: string }>;
}

export async function GET(request: NextRequest, context: RouteParams) {
  try {
    const { slug } = await context.params;
    const { authService, projectAccessService } = getAppContainer();
    const actor = await authService.resolveSessionUser(readSessionToken(request));
    const access = await projectAccessService.requireProjectAccess(actor, slug);
    return NextResponse.json({
      project: access.project,
      role: access.role,
      allowedEnvironments: access.allowedEnvironments
    });
  } catch (error) {
    return mapErrorToHttpResponse(error);
  }
}

export async function PATCH(request: NextRequest, context: RouteParams) {
  try {
    const { slug } = await context.params;
    const { authService, projectsService } = getAppContainer();
    const actor = await authService.resolveSessionUser(readSessionToken(request));
    const input = await parseJsonBody(request, updateProjectSchema);
    const project = await projectsService.updateProject(actor, slug, input);
    return NextResponse.json({ project });
  } catch (error) {
    return mapErrorToHttpResponse(error);
  }
}

export async function DELETE(request: NextRequest, context: RouteParams) {
  try {
    const { slug } = await context.params;
    const { authService, projectAccessService, projectsService } = getAppContainer();
    const actor = await authService.resolveSessionUser(readSessionToken(request));
    const access = await projectAccessService.requireProjectAccess(actor, slug);
    const unlockToken = readUnlockToken(request, access.project.id);
    await projectsService.deleteProject(actor, slug, unlockToken);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return mapErrorToHttpResponse(error);
  }
}
