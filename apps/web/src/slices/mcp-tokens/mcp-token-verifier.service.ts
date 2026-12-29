import type { TokenGenerator } from "@env-guard/crypto";
import type { EnvironmentType, McpScope } from "@env-guard/db";
import { ForbiddenError, UnauthorizedError } from "@/shared/errors/app-error";
import type { AuthRepository } from "@/slices/auth/auth.repository";
import type { ProjectAccessService } from "@/slices/projects/project-access.service";
import type { McpTokenRepository, VerifiedMcpToken } from "./mcp-tokens.repository";

export class McpTokenVerifierService {
  constructor(
    private readonly tokenRepository: McpTokenRepository,
    private readonly authRepository: AuthRepository,
    private readonly accessService: ProjectAccessService,
    private readonly tokenGenerator: TokenGenerator
  ) {}

  async verifyBearerToken(
    authorizationHeader: string | null,
    requiredEnvironment?: EnvironmentType,
    requiredScope: McpScope = "read"
  ): Promise<VerifiedMcpToken> {
    if (!authorizationHeader?.startsWith("Bearer ")) {
      throw new UnauthorizedError("Missing Bearer MCP token");
    }
    const plainToken = authorizationHeader.slice(7).trim();
    if (!plainToken) {
      throw new UnauthorizedError("Empty Bearer MCP token");
    }

    const tokenHash = this.tokenGenerator.hashToken(plainToken);
    const verified = await this.tokenRepository.findActiveByHash(tokenHash);
    if (!verified) {
      throw new UnauthorizedError("Invalid or revoked MCP token");
    }

    const owner = await this.authRepository.findUserById(verified.userId);
    if (!owner) {
      throw new UnauthorizedError("Token owner account no longer exists");
    }

    const currentAccess = await this.accessService.requireProjectAccess(
      { id: owner.id, name: owner.name, email: owner.email, globalRole: owner.globalRole },
      verified.projectSlug
    );
    const effectiveEnvironments = verified.allowedEnvironments.filter((env) =>
      currentAccess.allowedEnvironments.includes(env)
    );
    const effectiveScopes = verified.scopes.filter(
      (scope) => scope !== "write" || currentAccess.role !== "VIEWER"
    );

    if (!effectiveScopes.includes(requiredScope)) {
      throw new ForbiddenError(`MCP token lacks effective '${requiredScope}' permission`);
    }
    if (requiredEnvironment && !effectiveEnvironments.includes(requiredEnvironment)) {
      throw new ForbiddenError(`MCP token is not authorized for '${requiredEnvironment}'`);
    }

    await this.tokenRepository.touchLastUsed(verified.id);
    return {
      ...verified,
      allowedEnvironments: effectiveEnvironments,
      scopes: effectiveScopes
    };
  }
}
