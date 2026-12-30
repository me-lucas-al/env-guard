import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAppContainer } from "@/shared/container";
import { mapErrorToHttpResponse } from "@/shared/errors/error-mapper";
import { assertUuidParam } from "@/shared/http/parse-uuid";
import { readSessionToken } from "@/shared/security/cookies";

interface RouteParams {
  params: Promise<{ tokenId: string }>;
}

export async function DELETE(request: NextRequest, context: RouteParams) {
  try {
    const { tokenId } = await context.params;
    const validTokenId = assertUuidParam(tokenId, "tokenId");
    const { authService, mcpTokenService } = getAppContainer();
    const actor = await authService.resolveSessionUser(readSessionToken(request));
    await mcpTokenService.revokeToken(actor, validTokenId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return mapErrorToHttpResponse(error);
  }
}
