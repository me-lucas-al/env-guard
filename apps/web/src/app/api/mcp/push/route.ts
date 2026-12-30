import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAppContainer } from "@/shared/container";
import { mapErrorToHttpResponse } from "@/shared/errors/error-mapper";
import { extractClientIp } from "@/shared/http/client-ip";
import { parseJsonBody } from "@/shared/http/parse-body";
import { mcpPushSchema } from "@/slices/env-files/env-files.schema";

export async function POST(request: NextRequest) {
  try {
    const input = await parseJsonBody(request, mcpPushSchema);
    const { mcpTokenVerifierService, mcpPushService } = getAppContainer();
    const token = await mcpTokenVerifierService.verifyBearerToken(
      request.headers.get("authorization"),
      input.environment,
      "write",
      extractClientIp(request)
    );
    const result = await mcpPushService.pushEnvFile(token, input);
    return NextResponse.json(result);
  } catch (error) {
    return mapErrorToHttpResponse(error);
  }
}
