import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAppContainer } from "@/shared/container";
import { mapErrorToHttpResponse } from "@/shared/errors/error-mapper";
import { parseJsonBody } from "@/shared/http/parse-body";
import { assertUuidParam } from "@/shared/http/parse-uuid";
import { readSessionToken } from "@/shared/security/cookies";
import { upsertProjectMemberSchema } from "@/slices/team/team.schema";

interface RouteParams {
  params: Promise<{ slug: string }>;
}

export async function GET(request: NextRequest, context: RouteParams) {
  try {
    const { slug } = await context.params;
    const { authService, projectAccessService, teamService } = getAppContainer();
    const actor = await authService.resolveSessionUser(readSessionToken(request));
    const access = await projectAccessService.requireProjectAccess(actor, slug);
    const members = await teamService.listProjectMembers(actor, access.project.id);
    return NextResponse.json({ members });
  } catch (error) {
    return mapErrorToHttpResponse(error);
  }
}

export async function POST(request: NextRequest, context: RouteParams) {
  try {
    const { slug } = await context.params;
    const { authService, projectAccessService, teamService } = getAppContainer();
    const actor = await authService.resolveSessionUser(readSessionToken(request));
    const access = await projectAccessService.requireProjectAccess(actor, slug);
    const input = await parseJsonBody(request, upsertProjectMemberSchema);
    await teamService.assignProjectMember(actor, access.project.id, input);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return mapErrorToHttpResponse(error);
  }
}

export async function DELETE(request: NextRequest, context: RouteParams) {
  try {
    const { slug } = await context.params;
    const userId = assertUuidParam(request.nextUrl.searchParams.get("userId"), "userId");
    const { authService, projectAccessService, teamService } = getAppContainer();
    const actor = await authService.resolveSessionUser(readSessionToken(request));
    const access = await projectAccessService.requireProjectAccess(actor, slug);
    await teamService.removeProjectMember(actor, access.project.id, userId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return mapErrorToHttpResponse(error);
  }
}
