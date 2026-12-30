import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAppContainer } from "@/shared/container";
import { mapErrorToHttpResponse } from "@/shared/errors/error-mapper";
import { readSessionToken } from "@/shared/security/cookies";

export async function GET(request: NextRequest) {
  try {
    const { authService, auditService } = getAppContainer();
    const actor = await authService.resolveSessionUser(readSessionToken(request));
    const params = request.nextUrl.searchParams;
    const logs = await auditService.listAuditEvents(actor, {
      source: params.get("source"),
      projectSlug: params.get("projectSlug"),
      actor: params.get("actor"),
      action: params.get("action")
    });
    return NextResponse.json({ logs });
  } catch (error) {
    return mapErrorToHttpResponse(error);
  }
}
