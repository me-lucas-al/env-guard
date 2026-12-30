import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAppContainer } from "@/shared/container";
import { mapErrorToHttpResponse } from "@/shared/errors/error-mapper";
import { parseJsonBody } from "@/shared/http/parse-body";
import { readSessionToken } from "@/shared/security/cookies";
import { updateGlobalRoleSchema } from "@/slices/team/team.schema";

export async function GET(request: NextRequest) {
  try {
    const { authService, teamService } = getAppContainer();
    const actor = await authService.resolveSessionUser(readSessionToken(request));
    const users = await teamService.listUsers(actor);
    return NextResponse.json({ users });
  } catch (error) {
    return mapErrorToHttpResponse(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { authService, teamService } = getAppContainer();
    const actor = await authService.resolveSessionUser(readSessionToken(request));
    const input = await parseJsonBody(request, updateGlobalRoleSchema);
    const user = await teamService.changeGlobalRole(actor, input);
    return NextResponse.json({ user });
  } catch (error) {
    return mapErrorToHttpResponse(error);
  }
}
