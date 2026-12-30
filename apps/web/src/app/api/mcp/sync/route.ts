import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAppContainer } from "@/shared/container";
import { ValidationError } from "@/shared/errors/app-error";
import { mapErrorToHttpResponse } from "@/shared/errors/error-mapper";
import { extractClientIp } from "@/shared/http/client-ip";
import { envFileNameSchema, folderPathSchema } from "@/slices/env-files/env-files.schema";
import { environmentTypeSchema } from "@/slices/team/team.schema";

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams;
    const projectSlug = params.get("projectSlug") ?? "";
    if (!projectSlug) {
      throw new ValidationError("O parâmetro de consulta projectSlug é obrigatório");
    }
    const environment = environmentTypeSchema.parse(params.get("environment"));
    const folderPath = folderPathSchema.parse(params.get("folderPath") ?? ".");
    const fileName = envFileNameSchema.parse(params.get("fileName") ?? ".env");
    const mode = params.get("mode") === "diff" ? "diff" : "sync";

    const { mcpTokenVerifierService, mcpPullService } = getAppContainer();
    const token = await mcpTokenVerifierService.verifyBearerToken(
      request.headers.get("authorization"),
      environment,
      "read",
      extractClientIp(request)
    );
    const payload = await mcpPullService.pullEnvFile(
      token,
      projectSlug,
      environment,
      folderPath,
      fileName,
      mode
    );
    return NextResponse.json(payload);
  } catch (error) {
    return mapErrorToHttpResponse(error);
  }
}
