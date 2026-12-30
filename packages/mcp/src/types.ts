import type { EnvDiffSummary, EnvEntry } from "@env-guard/crypto";

export type McpEnvironmentType = "development" | "staging" | "production";

export interface McpProjectSummary {
  id: string;
  name: string;
  slug: string;
  allowedEnvironments: McpEnvironmentType[];
  scopes: ("read" | "write")[];
}

export interface McpEnvFileSummary {
  id: string;
  environment: McpEnvironmentType;
  folderPath: string;
  fileName: string;
  currentVersion: number;
  variableCount: number;
}

export interface McpSyncPayload {
  fileId: string;
  projectSlug: string;
  environment: McpEnvironmentType;
  folderPath: string;
  fileName: string;
  version: number;
  variables: EnvEntry[];
}

export interface McpPushInput {
  projectSlug: string;
  environment: McpEnvironmentType;
  folderPath: string;
  fileName: string;
  variables: EnvEntry[];
}

export interface McpPushResult {
  fileId: string;
  version: number;
  variableCount: number;
}

export interface WriteSyncResult {
  targetPath: string;
  backupPath: string | null;
  variableCount: number;
}

export interface EnvSyncService {
  readLocalEntries(folderPath: string, fileName: string): Promise<EnvEntry[]>;
  diffAgainstRemote(
    folderPath: string,
    fileName: string,
    remoteVariables: EnvEntry[]
  ): Promise<{ targetPath: string; existsLocally: boolean; diff: EnvDiffSummary }>;
  syncRemoteToLocal(
    folderPath: string,
    fileName: string,
    remoteVariables: EnvEntry[]
  ): Promise<WriteSyncResult>;
  writeEnvExample(folderPath: string, remoteVariables: EnvEntry[]): Promise<string>;
}

export interface EnvGuardApiClient {
  listProjects(): Promise<McpProjectSummary[]>;
  listEnvFiles(projectSlug: string, environment?: McpEnvironmentType): Promise<McpEnvFileSummary[]>;
  fetchEnvFile(
    projectSlug: string,
    environment: McpEnvironmentType,
    folderPath: string,
    fileName: string,
    mode?: "sync" | "diff"
  ): Promise<McpSyncPayload>;
  pushEnvFile(input: McpPushInput): Promise<McpPushResult>;
}
