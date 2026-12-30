import type { EnvironmentType } from "@env-guard/db";
import { UnauthorizedError } from "@/shared/errors/app-error";
import type { RateLimiter } from "@/shared/security/rate-limiter";
import type { AuditRepository } from "@/slices/audit/audit.repository";

export interface McpDeniedAuditInput {
  actorUserId: string | null;
  projectId: string | null;
  tokenPrefix: string;
  environment?: EnvironmentType;
  reason: string;
}

export function extractBearerToken(authorizationHeader: string | null): string {
  return authorizationHeader?.startsWith("Bearer ") ? authorizationHeader.slice(7).trim() : "";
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

export class AnonymousAuditThrottle {
  private readonly seenAt = new Map<string, number>();

  constructor(private readonly cooldownMs = 60_000) {}

  shouldLog(key: string): boolean {
    const now = Date.now();
    const last = this.seenAt.get(key);
    if (last !== undefined && now - last < this.cooldownMs) return false;
    if (this.seenAt.size >= 1000) {
      for (const [entryKey, ts] of this.seenAt.entries()) {
        if (now - ts >= this.cooldownMs) this.seenAt.delete(entryKey);
      }
    }
    this.seenAt.set(key, now);
    return true;
  }
}

export async function failAnonymousMcpAuth(
  auditRepository: AuditRepository,
  throttle: AnonymousAuditThrottle,
  rateLimiter: RateLimiter | undefined,
  clientIp: string,
  plainToken: string,
  environment?: EnvironmentType
): Promise<never> {
  rateLimiter?.recordFailure(`mcp-auth:${clientIp}`);
  const hasToken = plainToken.length > 0;
  const throttleKey = `${clientIp}:${hasToken ? "invalid" : "missing"}`;
  if (throttle.shouldLog(throttleKey)) {
    await recordMcpAccessDenied(auditRepository, {
      actorUserId: null,
      projectId: null,
      tokenPrefix: hasToken ? plainToken.slice(0, 14) : "ausente",
      environment,
      reason: hasToken ? "Token MCP inválido" : "Token Bearer MCP ausente"
    });
  }
  throw new UnauthorizedError(
    hasToken ? "Token MCP inválido ou revogado" : "Token Bearer MCP ausente"
  );
}
