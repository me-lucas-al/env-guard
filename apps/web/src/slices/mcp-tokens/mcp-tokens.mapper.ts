import type { EnvironmentType, McpScope } from "@env-guard/db";
import type { McpTokenView } from "./mcp-tokens.repository";

export interface RawMcpTokenRow {
  id: string;
  name: string;
  projectId: string;
  projectSlug: string;
  projectName: string;
  tokenPrefix: string;
  allowedEnvironments: EnvironmentType[];
  scopes: McpScope[];
  expiresAt: Date;
  lastUsedAt: Date | null;
  revokedAt: Date | null;
  createdAt: Date;
}

export function mapMcpTokenRow(row: RawMcpTokenRow): McpTokenView {
  return {
    id: row.id,
    name: row.name,
    projectId: row.projectId,
    projectSlug: row.projectSlug,
    projectName: row.projectName,
    tokenPrefix: row.tokenPrefix,
    allowedEnvironments: row.allowedEnvironments,
    scopes: row.scopes,
    expiresAt: row.expiresAt.toISOString(),
    lastUsedAt: row.lastUsedAt ? row.lastUsedAt.toISOString() : null,
    revokedAt: row.revokedAt ? row.revokedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString()
  };
}
