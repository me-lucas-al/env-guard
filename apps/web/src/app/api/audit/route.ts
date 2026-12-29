import type { AuditSource } from "@env-guard/db";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAppContainer } from "@/shared/container";
import { mapErrorToHttpResponse } from "@/shared/errors/error-mapper";
import { readSessionToken } from "@/shared/security/cookies";

export async function GET(request: NextRequest) {
  try {
    const { authService, projectsService, auditRepository } = getAppContainer();
    const actor = await authService.resolveSessionUser(readSessionToken(request));
    const sourceParam = request.nextUrl.searchParams.get("source");
    const source: AuditSource | undefined =
      sourceParam === "WEB" || sourceParam === "MCP" ? sourceParam : undefined;
    const action = request.nextUrl.searchParams.get("action") || undefined;

    let projectIds: string[] | undefined;
    if (actor.globalRole !== "ADMIN") {
      const allowedProjects = await projectsService.listProjects(actor);
      projectIds = allowedProjects.map((item) => item.id);
    }

    const logs = await auditRepository.listEvents({ projectIds, source, action, limit: 150 });
    return NextResponse.json({ logs });
  } catch (error) {
    return mapErrorToHttpResponse(error);
  }
}
