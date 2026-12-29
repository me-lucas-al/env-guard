import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { getAppContainer } from "@/shared/container";
import { mapErrorToHttpResponse } from "@/shared/errors/error-mapper";

export async function GET(request: NextRequest) {
  try {
    const { mcpTokenVerifierService } = getAppContainer();
    const token = await mcpTokenVerifierService.verifyBearerToken(
      request.headers.get("authorization"),
      undefined,
      "read"
    );
    return NextResponse.json({
      projects: [
        {
          id: token.projectId,
          name: token.projectName,
          slug: token.projectSlug,
          allowedEnvironments: token.allowedEnvironments,
          scopes: token.scopes
        }
      ]
    });
  } catch (error) {
    return mapErrorToHttpResponse(error);
  }
}
