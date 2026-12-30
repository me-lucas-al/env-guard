export type EnvironmentType = "development" | "staging" | "production";
export type RoleType = "ADMIN" | "DEVELOPER" | "VIEWER";

export interface SessionUserDto {
  id: string;
  name: string;
  email: string;
  globalRole: RoleType;
}

export interface ProjectSummaryDto {
  id: string;
  name: string;
  slug: string;
  description: string;
  role: RoleType;
  allowedEnvironments: EnvironmentType[];
  envFileCount: number;
  createdAt: string;
}

export interface EnvFileMetaDto {
  id: string;
  environment: EnvironmentType;
  folderPath: string;
  fileName: string;
  currentVersion: number;
  variableCount: number;
  updatedAt: string;
}

export interface EnvVariableDto {
  key: string;
  value: string;
  description: string;
}

export interface VersionHistoryDto {
  versionNumber: number;
  createdByName: string | null;
  createdAt: string;
  variableCount: number;
  keys: string[];
  addedKeys: string[];
  removedKeys: string[];
  changedKeys: string[];
}

export interface GlobalSearchHitDto {
  key: string;
  projectSlug: string;
  projectName: string;
  environment: EnvironmentType;
  folderPath: string;
  fileName: string;
  fileId: string;
}

export interface McpTokenDto {
  id: string;
  name: string;
  projectSlug: string;
  projectName: string;
  tokenPrefix: string;
  allowedEnvironments: EnvironmentType[];
  scopes: ("read" | "write")[];
  expiresAt: string;
  lastUsedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
}

export interface AuditLogDto {
  id: string;
  actorName: string | null;
  actorEmail: string | null;
  projectSlug: string | null;
  source: "WEB" | "MCP";
  action: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface TeamUserDto {
  id: string;
  name: string;
  email: string;
  globalRole: RoleType;
  createdAt: string;
}

export interface ProjectMemberDto {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: RoleType;
  allowedEnvironments: EnvironmentType[];
}
