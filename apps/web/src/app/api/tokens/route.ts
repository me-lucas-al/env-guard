import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAppContainer } from "@/shared/container";
import { mapErrorToHttpResponse } from "@/shared/errors/error-mapper";
import { parseJsonBody } from "@/shared/http/parse-body";
import { readSessionToken, readUnlockToken } from "@/shared/security/cookies";
import { createMcpTokenSchema } from "@/slices/mcp-tokens/mcp-tokens.schema";

export async function GET(request: NextRequest) {
  try {
    const { authService, mcpTokenService } = getAppContainer();
    const actor = await authService.resolveSessionUser(readSessionToken(request));
    const tokens = await mcpTokenService.listTokens(actor);
    return NextResponse.json({ tokens });
  } catch (error) {
    return mapErrorToHttpResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const { authService, projectAccessService, mcpTokenService } = getAppContainer();
    const actor = await authService.resolveSessionUser(readSessionToken(request));
    const input = await parseJsonBody(request, createMcpTokenSchema);
    const access = await projectAccessService.requireProjectAccess(actor, input.projectSlug);
    const unlockToken = readUnlockToken(request, access.project.id);
    const created = await mcpTokenService.createScopedToken(actor, input, unlockToken);
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return mapErrorToHttpResponse(error);
  }
}
