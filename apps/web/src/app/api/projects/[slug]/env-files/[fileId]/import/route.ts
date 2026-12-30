import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAppContainer } from "@/shared/container";
import { mapErrorToHttpResponse } from "@/shared/errors/error-mapper";
import { parseJsonBody } from "@/shared/http/parse-body";
import { assertUuidParam } from "@/shared/http/parse-uuid";
import { readSessionToken, readUnlockToken } from "@/shared/security/cookies";
import { importRawEnvSchema } from "@/slices/env-files/env-files.schema";

interface RouteParams {
  params: Promise<{ slug: string; fileId: string }>;
}

export async function POST(request: NextRequest, context: RouteParams) {
  try {
    const { slug, fileId } = await context.params;
    const validFileId = assertUuidParam(fileId, "fileId");
    const { authService, projectAccessService, envVariablesWriteService } = getAppContainer();
    const actor = await authService.resolveSessionUser(readSessionToken(request));
    const access = await projectAccessService.requireProjectAccess(actor, slug);
    const input = await parseJsonBody(request, importRawEnvSchema);
    const result = await envVariablesWriteService.importRawContent(
      actor,
      slug,
      validFileId,
      readUnlockToken(request, access.project.id),
      input.rawContent
    );
    return NextResponse.json(result);
  } catch (error) {
    return mapErrorToHttpResponse(error);
  }
}
