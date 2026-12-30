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
  lastUsedAt: Date | null;
  revokedAt: Date | null;
  createdAt: Date;
}

export function mapMcpTokenRow(row: RawMcpTokenRow): McpTokenView {
  return {
    ...row,
    lastUsedAt: row.lastUsedAt ? row.lastUsedAt.toISOString() : null,
    revokedAt: row.revokedAt ? row.revokedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString()
  };
}
