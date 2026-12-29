import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAppContainer } from "@/shared/container";
import { mapErrorToHttpResponse } from "@/shared/errors/error-mapper";
import { parseJsonBody } from "@/shared/http/parse-body";
import { readSessionToken, readUnlockToken } from "@/shared/security/cookies";
import { createEnvFileSchema } from "@/slices/env-files/env-files.schema";

interface RouteParams {
  params: Promise<{ slug: string }>;
}

export async function GET(request: NextRequest, context: RouteParams) {
  try {
    const { slug } = await context.params;
    const { authService, envFilesReadService } = getAppContainer();
    const actor = await authService.resolveSessionUser(readSessionToken(request));
    const files = await envFilesReadService.listProjectFiles(actor, slug);
    return NextResponse.json({ files });
  } catch (error) {
    return mapErrorToHttpResponse(error);
  }
}

export async function POST(request: NextRequest, context: RouteParams) {
  try {
    const { slug } = await context.params;
    const { authService, projectAccessService, envFilesWriteService } = getAppContainer();
    const actor = await authService.resolveSessionUser(readSessionToken(request));
    const access = await projectAccessService.requireProjectAccess(actor, slug);
    const input = await parseJsonBody(request, createEnvFileSchema);
    const file = await envFilesWriteService.createEnvFile(
      actor,
      slug,
      readUnlockToken(request, access.project.id),
      input
    );
    return NextResponse.json({ file }, { status: 201 });
  } catch (error) {
    return mapErrorToHttpResponse(error);
  }
}
