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
  tokenPrefix: string;
  allowedEnvironments: EnvironmentType[];
  scopes: McpScope[];
}

export interface StoredMcpTokenRecord extends VerifiedMcpToken {
  revokedAt: Date | null;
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
  findByHash(tokenHash: string): Promise<StoredMcpTokenRecord | null>;
  touchLastUsed(tokenId: string): Promise<void>;
  revokeToken(tokenId: string, actorUserId: string, isAdmin: boolean): Promise<boolean>;
}
