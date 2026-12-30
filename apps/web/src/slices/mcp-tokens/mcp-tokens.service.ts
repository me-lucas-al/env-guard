import type { TokenGenerator } from "@env-guard/crypto";
import { NotFoundError } from "@/shared/errors/app-error";
import type { AuditRepository } from "@/slices/audit/audit.repository";
import type { AuthUser } from "@/slices/auth/auth.repository";
import type { ProjectAccessService } from "@/slices/projects/project-access.service";
import type { McpTokenRepository, McpTokenView } from "./mcp-tokens.repository";
import type { CreateMcpTokenInput } from "./mcp-tokens.schema";

export class McpTokenService {
  constructor(
    private readonly tokenRepository: McpTokenRepository,
    private readonly accessService: ProjectAccessService,
    private readonly tokenGenerator: TokenGenerator,
    private readonly auditRepository: AuditRepository
  ) {}

  async listTokens(actor: AuthUser): Promise<McpTokenView[]> {
    return this.tokenRepository.listByUser(actor.id, actor.globalRole === "ADMIN");
  }

  async createScopedToken(
    actor: AuthUser,
    input: CreateMcpTokenInput
  ): Promise<{ token: McpTokenView; plainToken: string }> {
    const access = await this.accessService.requireProjectAccess(actor, input.projectSlug);
    const wantsWrite = input.scopes.includes("write");

    for (const environment of input.allowedEnvironments) {
      this.accessService.assertEnvironmentAccess(access, environment, wantsWrite);
    }

    const generated = this.tokenGenerator.generateToken("eg_live_");
    const token = await this.tokenRepository.createToken({
      userId: actor.id,
      projectId: access.project.id,
      name: input.name,
      tokenPrefix: generated.tokenPrefix,
      tokenHash: generated.tokenHash,
      allowedEnvironments: input.allowedEnvironments,
      scopes: input.scopes
    });

    await this.auditRepository.recordEvent({
      actorUserId: actor.id,
      projectId: access.project.id,
      source: "WEB",
      action: "MCP_TOKEN_CREATED",
      metadata: {
        tokenPrefix: generated.tokenPrefix,
        allowedEnvironments: input.allowedEnvironments,
        scopes: input.scopes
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
      throw new NotFoundError("MCP token not found");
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
