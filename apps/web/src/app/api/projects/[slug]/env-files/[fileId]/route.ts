import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAppContainer } from "@/shared/container";
import { mapErrorToHttpResponse } from "@/shared/errors/error-mapper";
import { parseJsonBody } from "@/shared/http/parse-body";
import { assertUuidParam } from "@/shared/http/parse-uuid";
import { readSessionToken, readUnlockToken } from "@/shared/security/cookies";
import { saveEnvVariablesSchema } from "@/slices/env-files/env-files.schema";

interface RouteParams {
  params: Promise<{ slug: string; fileId: string }>;
}

export async function GET(request: NextRequest, context: RouteParams) {
  try {
    const { slug, fileId } = await context.params;
    const validFileId = assertUuidParam(fileId, "fileId");
    const { authService, projectAccessService, envFilesReadService } = getAppContainer();
    const actor = await authService.resolveSessionUser(readSessionToken(request));
    const access = await projectAccessService.requireProjectAccess(actor, slug);
    const data = await envFilesReadService.getDecryptedFile(
      actor,
      slug,
      validFileId,
      readUnlockToken(request, access.project.id)
    );
    return NextResponse.json(data);
  } catch (error) {
    return mapErrorToHttpResponse(error);
  }
}

export async function PUT(request: NextRequest, context: RouteParams) {
  try {
    const { slug, fileId } = await context.params;
    const validFileId = assertUuidParam(fileId, "fileId");
    const { authService, projectAccessService, envVariablesWriteService } = getAppContainer();
    const actor = await authService.resolveSessionUser(readSessionToken(request));
    const access = await projectAccessService.requireProjectAccess(actor, slug);
    const input = await parseJsonBody(request, saveEnvVariablesSchema);
    const result = await envVariablesWriteService.saveVariables(
      actor,
      slug,
      validFileId,
      readUnlockToken(request, access.project.id),
      input.variables
    );
    return NextResponse.json(result);
  } catch (error) {
    return mapErrorToHttpResponse(error);
  }
}

export async function DELETE(request: NextRequest, context: RouteParams) {
  try {
    const { slug, fileId } = await context.params;
    const validFileId = assertUuidParam(fileId, "fileId");
    const { authService, projectAccessService, envFilesWriteService } = getAppContainer();
    const actor = await authService.resolveSessionUser(readSessionToken(request));
    const access = await projectAccessService.requireProjectAccess(actor, slug);
    await envFilesWriteService.deleteEnvFile(
      actor,
      slug,
      validFileId,
      readUnlockToken(request, access.project.id)
    );
    return NextResponse.json({ ok: true });
  } catch (error) {
    return mapErrorToHttpResponse(error);
  }
}
