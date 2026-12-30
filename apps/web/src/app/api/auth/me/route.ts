import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAppContainer } from "@/shared/container";
import { mapErrorToHttpResponse } from "@/shared/errors/error-mapper";
import { readSessionToken } from "@/shared/security/cookies";

export async function GET(request: NextRequest) {
  try {
    const { authService } = getAppContainer();
    const user = await authService.resolveSessionUser(readSessionToken(request));
    return NextResponse.json({ user });
  } catch (error) {
    return mapErrorToHttpResponse(error);
  }
}
