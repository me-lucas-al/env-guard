import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAppContainer } from "@/shared/container";
import { mapErrorToHttpResponse } from "@/shared/errors/error-mapper";
import { readSessionToken } from "@/shared/security/cookies";

export async function GET(request: NextRequest) {
  try {
    const query = request.nextUrl.searchParams.get("q") ?? "";
    const { authService, globalSearchService } = getAppContainer();
    const actor = await authService.resolveSessionUser(readSessionToken(request));
    const hits = await globalSearchService.searchAllowedKeys(actor, query);
    return NextResponse.json({ hits });
  } catch (error) {
    return mapErrorToHttpResponse(error);
  }
}
