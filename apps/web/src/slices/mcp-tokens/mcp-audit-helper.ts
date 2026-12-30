import type { EnvironmentType } from "@env-guard/db";
import type { AuditRepository } from "@/slices/audit/audit.repository";

export interface McpDeniedAuditInput {
  actorUserId: string | null;
  projectId: string | null;
  tokenPrefix: string;
  environment?: EnvironmentType;
  reason: string;
}

export function extractBearerToken(authorizationHeader: string | null): string {
  if (!authorizationHeader?.startsWith("Bearer ")) {
    return "";
  }
  return authorizationHeader.slice(7).trim();
}

export async function recordMcpAccessDenied(
  auditRepository: AuditRepository,
  input: McpDeniedAuditInput
): Promise<void> {
  await auditRepository.recordEvent({
    actorUserId: input.actorUserId,
    projectId: input.projectId,
    source: "MCP",
    action: "MCP_ACCESS_DENIED",
    metadata: {
      tokenPrefix: input.tokenPrefix,
      environment: input.environment ?? null,
      reason: input.reason
    }
  });
}
