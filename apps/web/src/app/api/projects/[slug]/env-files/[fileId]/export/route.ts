import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAppContainer } from "@/shared/container";
import { mapErrorToHttpResponse } from "@/shared/errors/error-mapper";
import { assertUuidParam } from "@/shared/http/parse-uuid";
import { readSessionToken, readUnlockToken } from "@/shared/security/cookies";

interface RouteParams {
  params: Promise<{ slug: string; fileId: string }>;
}

export async function GET(request: NextRequest, context: RouteParams) {
  try {
    const { slug, fileId } = await context.params;
    const validFileId = assertUuidParam(fileId, "fileId");
    const format = request.nextUrl.searchParams.get("format") === "example" ? "example" : "env";
    const { authService, projectAccessService, envFilesReadService } = getAppContainer();
    const actor = await authService.resolveSessionUser(readSessionToken(request));
    const access = await projectAccessService.requireProjectAccess(actor, slug);
    const exported = await envFilesReadService.exportFileContent(
      actor,
      slug,
      validFileId,
      readUnlockToken(request, access.project.id),
      format
    );
    return NextResponse.json(exported);
  } catch (error) {
    return mapErrorToHttpResponse(error);
  }
}
