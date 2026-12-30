import type { TokenGenerator } from "@env-guard/crypto";
import { NotFoundError } from "@/shared/errors/app-error";
import type { AuditRepository } from "@/slices/audit/audit.repository";
import type { AuthUser } from "@/slices/auth/auth.repository";
import type { ProjectAccessService } from "@/slices/projects/project-access.service";
import type { ProjectSecretAuthorizer } from "@/slices/projects/project-secret-authorizer.service";
import type { McpTokenRepository, McpTokenView } from "./mcp-tokens.repository";
import type { CreateMcpTokenInput } from "./mcp-tokens.schema";

const DAY_MS = 24 * 60 * 60 * 1000;

export class McpTokenService {
  constructor(
    private readonly tokenRepository: McpTokenRepository,
    private readonly accessService: ProjectAccessService,
    private readonly secretAuthorizer: ProjectSecretAuthorizer,
    private readonly tokenGenerator: TokenGenerator,
    private readonly auditRepository: AuditRepository
  ) {}

  async listTokens(actor: AuthUser): Promise<McpTokenView[]> {
    return this.tokenRepository.listByUser(actor.id, actor.globalRole === "ADMIN");
  }

  async createScopedToken(
    actor: AuthUser,
    input: CreateMcpTokenInput,
    unlockToken: string | null = null
  ): Promise<{ token: McpTokenView; plainToken: string }> {
    const access = await this.accessService.requireProjectAccess(actor, input.projectSlug);
    const wantsWrite = input.scopes.includes("write");

    for (const environment of input.allowedEnvironments) {
      this.accessService.assertEnvironmentAccess(access, environment, wantsWrite);
    }

    await this.secretAuthorizer.assertAuthorized(
      actor.id,
      access.project.id,
      unlockToken,
      input.password
    );

    const generated = this.tokenGenerator.generateToken("eg_live_");
    const expiresAt = new Date(Date.now() + input.expiresInDays * DAY_MS);
    const token = await this.tokenRepository.createToken({
      userId: actor.id,
      projectId: access.project.id,
      name: input.name,
      tokenPrefix: generated.tokenPrefix,
      tokenHash: generated.tokenHash,
      allowedEnvironments: input.allowedEnvironments,
      scopes: input.scopes,
      expiresAt
    });

    await this.auditRepository.recordEvent({
      actorUserId: actor.id,
      projectId: access.project.id,
      source: "WEB",
      action: "MCP_TOKEN_CREATED",
      metadata: {
        tokenPrefix: generated.tokenPrefix,
        allowedEnvironments: input.allowedEnvironments,
        scopes: input.scopes,
        expiresAt: expiresAt.toISOString()
      }
    });

    return { token, plainToken: generated.plainToken };
  }

  async revokeToken(actor: AuthUser, tokenId: string): Promise<void> {
    const revoked = await this.tokenRepository.revokeToken(
      tokenId,
      actor.id,
      actor.globalRole === "ADMIN"
    );
    if (!revoked) {
      throw new NotFoundError("Token MCP não encontrado");
    }
    await this.auditRepository.recordEvent({
      actorUserId: actor.id,
      projectId: null,
      source: "WEB",
      action: "MCP_TOKEN_REVOKED",
      metadata: { tokenId }
    });
  }
}
