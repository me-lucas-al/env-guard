import type { EnvironmentType, McpScope } from "@env-guard/db";
import { ForbiddenError } from "@/shared/errors/app-error";
import type { AuditRepository } from "@/slices/audit/audit.repository";
import { recordMcpAccessDenied } from "./mcp-audit-helper";
import type { StoredMcpTokenRecord } from "./mcp-tokens.repository";

export async function assertEffectiveMcpPermissions(
  auditRepository: AuditRepository,
  stored: StoredMcpTokenRecord,
  actorUserId: string,
  effectiveEnvs: EnvironmentType[],
  effectiveScopes: McpScope[],
  requiredScope: McpScope,
  requiredEnv?: EnvironmentType
): Promise<void> {
  if (!effectiveScopes.includes(requiredScope)) {
    const reason = `Token MCP sem permissão efetiva de '${requiredScope}'`;
    await recordMcpAccessDenied(auditRepository, {
      actorUserId,
      projectId: stored.projectId,
      tokenPrefix: stored.tokenPrefix,
      environment: requiredEnv,
      reason
    });
    throw new ForbiddenError(reason);
  }
  if (requiredEnv && !effectiveEnvs.includes(requiredEnv)) {
    const reason = `Token MCP não autorizado para o ambiente '${requiredEnv}'`;
    await recordMcpAccessDenied(auditRepository, {
      actorUserId,
      projectId: stored.projectId,
      tokenPrefix: stored.tokenPrefix,
      environment: requiredEnv,
      reason
    });
    throw new ForbiddenError(reason);
  }
}
