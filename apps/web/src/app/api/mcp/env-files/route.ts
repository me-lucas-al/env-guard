import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAppContainer } from "@/shared/container";
import { ValidationError } from "@/shared/errors/app-error";
import { mapErrorToHttpResponse } from "@/shared/errors/error-mapper";
import { extractClientIp } from "@/shared/http/client-ip";
import { environmentTypeSchema } from "@/slices/team/team.schema";

export async function GET(request: NextRequest) {
  try {
    const projectSlug = request.nextUrl.searchParams.get("projectSlug") ?? "";
    if (!projectSlug) {
      throw new ValidationError("O parâmetro de consulta projectSlug é obrigatório");
    }
    const envRaw = request.nextUrl.searchParams.get("environment");
    const environment = envRaw ? environmentTypeSchema.parse(envRaw) : undefined;

    const { mcpTokenVerifierService, mcpPullService } = getAppContainer();
    const token = await mcpTokenVerifierService.verifyBearerToken(
      request.headers.get("authorization"),
      environment,
      "read",
      extractClientIp(request)
    );
    const files = await mcpPullService.listAuthorizedFiles(token, projectSlug, environment);
    return NextResponse.json({ files });
  } catch (error) {
    return mapErrorToHttpResponse(error);
  }
}
