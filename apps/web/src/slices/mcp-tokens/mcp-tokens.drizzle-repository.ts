import type { DatabaseClient, EnvironmentType, McpScope } from "@env-guard/db";
import { and, desc, eq, isNull, mcpTokens, projects } from "@env-guard/db";
import { mapMcpTokenRow } from "./mcp-tokens.mapper";
import type {
  McpTokenRepository,
  McpTokenView,
  StoredMcpTokenRecord
} from "./mcp-tokens.repository";

export class DrizzleMcpTokenRepository implements McpTokenRepository {
  constructor(private readonly db: DatabaseClient) {}

  async listByUser(userId: string, isAdmin: boolean): Promise<McpTokenView[]> {
    const rows = await this.db
      .select({
        id: mcpTokens.id,
        name: mcpTokens.name,
        projectId: mcpTokens.projectId,
        projectSlug: projects.slug,
        projectName: projects.name,
        tokenPrefix: mcpTokens.tokenPrefix,
        allowedEnvironments: mcpTokens.allowedEnvironments,
        scopes: mcpTokens.scopes,
        expiresAt: mcpTokens.expiresAt,
        lastUsedAt: mcpTokens.lastUsedAt,
        revokedAt: mcpTokens.revokedAt,
        createdAt: mcpTokens.createdAt
      })
      .from(mcpTokens)
      .innerJoin(projects, eq(mcpTokens.projectId, projects.id))
      .where(isAdmin ? undefined : eq(mcpTokens.userId, userId))
      .orderBy(desc(mcpTokens.createdAt));

    return rows.map(mapMcpTokenRow);
  }

  async createToken(input: {
    userId: string;
    projectId: string;
    name: string;
    tokenPrefix: string;
    tokenHash: string;
    allowedEnvironments: EnvironmentType[];
    scopes: McpScope[];
    expiresAt: Date;
  }): Promise<McpTokenView> {
    const [created] = await this.db.insert(mcpTokens).values(input).returning();
    const [project] = await this.db
      .select({ slug: projects.slug, name: projects.name })
      .from(projects)
      .where(eq(projects.id, input.projectId))
      .limit(1);
    if (!created || !project) {
      throw new Error("Failed to persist MCP token");
    }
    return mapMcpTokenRow({ ...created, projectSlug: project.slug, projectName: project.name });
  }

  async findByHash(tokenHash: string): Promise<StoredMcpTokenRecord | null> {
    const [row] = await this.db
      .select({
        id: mcpTokens.id,
        userId: mcpTokens.userId,
        projectId: mcpTokens.projectId,
        projectSlug: projects.slug,
        projectName: projects.name,
        tokenPrefix: mcpTokens.tokenPrefix,
        allowedEnvironments: mcpTokens.allowedEnvironments,
        scopes: mcpTokens.scopes,
        expiresAt: mcpTokens.expiresAt,
        revokedAt: mcpTokens.revokedAt
      })
      .from(mcpTokens)
      .innerJoin(projects, eq(mcpTokens.projectId, projects.id))
      .where(eq(mcpTokens.tokenHash, tokenHash))
      .limit(1);
    return row ?? null;
  }

  async touchLastUsed(tokenId: string): Promise<void> {
    await this.db
      .update(mcpTokens)
      .set({ lastUsedAt: new Date() })
      .where(eq(mcpTokens.id, tokenId));
  }

  async revokeToken(tokenId: string, actorUserId: string, isAdmin: boolean): Promise<boolean> {
    const ownerCondition = isAdmin
      ? eq(mcpTokens.id, tokenId)
      : and(eq(mcpTokens.id, tokenId), eq(mcpTokens.userId, actorUserId));
    const updated = await this.db
      .update(mcpTokens)
      .set({ revokedAt: new Date() })
      .where(and(ownerCondition, isNull(mcpTokens.revokedAt)))
      .returning({ id: mcpTokens.id });
    return updated.length > 0;
  }
}
