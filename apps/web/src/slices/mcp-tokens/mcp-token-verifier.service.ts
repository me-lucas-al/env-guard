import type { TokenGenerator } from "@env-guard/crypto";
import type { EnvironmentType, McpScope } from "@env-guard/db";
import { ForbiddenError, UnauthorizedError } from "@/shared/errors/app-error";
import type { AuditRepository } from "@/slices/audit/audit.repository";
import type { AuthRepository } from "@/slices/auth/auth.repository";
import type { ProjectAccessService } from "@/slices/projects/project-access.service";
import { extractBearerToken, recordMcpAccessDenied } from "./mcp-audit-helper";
import type { McpTokenRepository, VerifiedMcpToken } from "./mcp-tokens.repository";

export class McpTokenVerifierService {
  constructor(
    private readonly tokenRepository: McpTokenRepository,
    private readonly authRepository: AuthRepository,
    private readonly accessService: ProjectAccessService,
    private readonly tokenGenerator: TokenGenerator,
    private readonly auditRepository: AuditRepository
  ) {}

  async verifyBearerToken(
    authorizationHeader: string | null,
    requiredEnvironment?: EnvironmentType,
    requiredScope: McpScope = "read"
  ): Promise<VerifiedMcpToken> {
    const plainToken = extractBearerToken(authorizationHeader);
    if (!plainToken) {
      await recordMcpAccessDenied(this.auditRepository, {
        actorUserId: null,
        projectId: null,
        tokenPrefix: "missing",
        environment: requiredEnvironment,
        reason: "Missing Bearer MCP token"
      });
      throw new UnauthorizedError("Missing Bearer MCP token");
    }

    const stored = await this.tokenRepository.findByHash(this.tokenGenerator.hashToken(plainToken));
    if (!stored) {
      await recordMcpAccessDenied(this.auditRepository, {
        actorUserId: null,
        projectId: null,
        tokenPrefix: plainToken.slice(0, 14),
        environment: requiredEnvironment,
        reason: "Invalid MCP token"
      });
      throw new UnauthorizedError("Invalid or revoked MCP token");
    }

    const owner = await this.authRepository.findUserById(stored.userId);
    const deny = (reason: string, actorId: string | null = owner ? owner.id : null) =>
      recordMcpAccessDenied(this.auditRepository, {
        actorUserId: actorId,
        projectId: stored.projectId,
        tokenPrefix: stored.tokenPrefix,
        environment: requiredEnvironment,
        reason
      });

    if (stored.revokedAt) {
      await deny("Revoked MCP token");
      throw new UnauthorizedError("Invalid or revoked MCP token");
    }
    if (!owner) {
      await deny("Token owner account no longer exists", null);
      throw new UnauthorizedError("Token owner account no longer exists");
    }

    let currentAccess;
    try {
      currentAccess = await this.accessService.requireProjectAccess(
        { id: owner.id, name: owner.name, email: owner.email, globalRole: owner.globalRole },
        stored.projectSlug
      );
    } catch (error) {
      await deny(error instanceof Error ? error.message : "Project access denied");
      throw error;
    }

    const effectiveEnvironments = stored.allowedEnvironments.filter((env) =>
      currentAccess.allowedEnvironments.includes(env)
    );
    const effectiveScopes = stored.scopes.filter(
      (scope) => scope !== "write" || currentAccess.role !== "VIEWER"
    );

    if (!effectiveScopes.includes(requiredScope)) {
      const reason = `MCP token lacks effective '${requiredScope}' permission`;
      await deny(reason);
      throw new ForbiddenError(reason);
    }
    if (requiredEnvironment && !effectiveEnvironments.includes(requiredEnvironment)) {
      const reason = `MCP token is not authorized for '${requiredEnvironment}'`;
      await deny(reason);
      throw new ForbiddenError(reason);
    }

    await this.tokenRepository.touchLastUsed(stored.id);
    return { ...stored, allowedEnvironments: effectiveEnvironments, scopes: effectiveScopes };
  }
}
