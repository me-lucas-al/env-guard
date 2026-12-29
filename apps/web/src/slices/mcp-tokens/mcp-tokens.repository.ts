import type { EnvironmentType, McpScope } from "@env-guard/db";

export interface McpTokenView {
  id: string;
  name: string;
  projectId: string;
  projectSlug: string;
  projectName: string;
  tokenPrefix: string;
  allowedEnvironments: EnvironmentType[];
  scopes: McpScope[];
  lastUsedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
}

export interface VerifiedMcpToken {
  id: string;
  userId: string;
  projectId: string;
  projectSlug: string;
  projectName: string;
  allowedEnvironments: EnvironmentType[];
  scopes: McpScope[];
}

export interface McpTokenRepository {
  listByUser(userId: string, isAdmin: boolean): Promise<McpTokenView[]>;
  createToken(input: {
    userId: string;
    projectId: string;
    name: string;
    tokenPrefix: string;
    tokenHash: string;
    allowedEnvironments: EnvironmentType[];
    scopes: McpScope[];
  }): Promise<McpTokenView>;
  findActiveByHash(tokenHash: string): Promise<VerifiedMcpToken | null>;
  touchLastUsed(tokenId: string): Promise<void>;
  revokeToken(tokenId: string, actorUserId: string, isAdmin: boolean): Promise<boolean>;
}
