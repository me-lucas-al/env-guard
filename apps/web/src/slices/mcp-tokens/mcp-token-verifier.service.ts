import type { TokenGenerator } from "@env-guard/crypto";
import type { EnvironmentType, McpScope } from "@env-guard/db";
import { UnauthorizedError } from "@/shared/errors/app-error";
import type { RateLimiter } from "@/shared/security/rate-limiter";
import type { AuditRepository } from "@/slices/audit/audit.repository";
import type { AuthRepository } from "@/slices/auth/auth.repository";
import type { ProjectAccessService } from "@/slices/projects/project-access.service";
import {
  AnonymousAuditThrottle,
  extractBearerToken,
  failAnonymousMcpAuth,
  recordMcpAccessDenied
} from "./mcp-audit-helper";
import { assertEffectiveMcpPermissions } from "./mcp-permission-guard";
import type { McpTokenRepository, VerifiedMcpToken } from "./mcp-tokens.repository";

export class McpTokenVerifierService {
  private readonly anonymousThrottle = new AnonymousAuditThrottle();

  constructor(
    private readonly tokenRepository: McpTokenRepository,
    private readonly authRepository: AuthRepository,
    private readonly accessService: ProjectAccessService,
    private readonly tokenGenerator: TokenGenerator,
    private readonly auditRepository: AuditRepository,
    private readonly mcpRateLimiter?: RateLimiter
  ) {}

  async verifyBearerToken(
    authHeader: string | null,
    env?: EnvironmentType,
    scope: McpScope = "read",
    clientIp = "unknown"
  ): Promise<VerifiedMcpToken> {
    const rateKey = `mcp-auth:${clientIp}`;
    this.mcpRateLimiter?.assertAllowed(rateKey);
    const plain = extractBearerToken(authHeader);
    const stored = plain
      ? await this.tokenRepository.findByHash(this.tokenGenerator.hashToken(plain))
      : null;
    if (!stored) {
      return failAnonymousMcpAuth(
        this.auditRepository,
        this.anonymousThrottle,
        this.mcpRateLimiter,
        clientIp,
        plain,
        env
      );
    }

    const owner = await this.authRepository.findUserById(stored.userId);
    if (stored.revokedAt || stored.expiresAt.getTime() <= Date.now()) {
      this.mcpRateLimiter?.recordFailure(rateKey);
      const isExpired = !stored.revokedAt;
      await recordMcpAccessDenied(this.auditRepository, {
        actorUserId: owner ? owner.id : null,
        projectId: stored.projectId,
        tokenPrefix: stored.tokenPrefix,
        environment: env,
        reason: isExpired ? "Token MCP expirado" : "Token MCP revogado"
      });
      throw new UnauthorizedError(
        isExpired ? "Token MCP expirado" : "Token MCP inválido ou revogado"
      );
    }
    if (!owner) {
      await recordMcpAccessDenied(this.auditRepository, {
        actorUserId: null,
        projectId: stored.projectId,
        tokenPrefix: stored.tokenPrefix,
        environment: env,
        reason: "Conta proprietária do token não existe mais"
      });
      throw new UnauthorizedError("Conta proprietária do token não existe mais");
    }

    const access = await this.accessService.requireProjectAccess(owner, stored.projectSlug);
    const envs = stored.allowedEnvironments.filter((e) => access.allowedEnvironments.includes(e));
    const scopes = stored.scopes.filter((s) => s !== "write" || access.role !== "VIEWER");
    await assertEffectiveMcpPermissions(
      this.auditRepository,
      stored,
      owner.id,
      envs,
      scopes,
      scope,
      env
    );

    await this.tokenRepository.touchLastUsed(stored.id);
    return { ...stored, allowedEnvironments: envs, scopes };
  }
}
