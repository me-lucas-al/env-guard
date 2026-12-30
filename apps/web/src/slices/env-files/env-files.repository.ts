import type { EnvironmentType } from "@env-guard/db";

export interface EnvFileMeta {
  id: string;
  projectId: string;
  environmentId: string;
  environment: EnvironmentType;
  folderPath: string;
  fileName: string;
  currentVersion: number;
  variableCount: number;
  updatedAt: string;
}

export interface StoredEncryptedVariable {
  id: string;
  key: string;
  encryptedValue: string;
  iv: string;
  authTag: string;
  description: string;
}

export interface EncryptedVariableWrite {
  key: string;
  encryptedValue: string;
  iv: string;
  authTag: string;
  description: string;
}

export interface StoredVersionSnapshot {
  id: string;
  versionNumber: number;
  encryptedSnapshot: string;
  iv: string;
  authTag: string;
  createdByName: string | null;
  createdAt: string;
}

export interface EnvFileRepository {
  findEnvironmentId(projectId: string, type: EnvironmentType): Promise<string | null>;
  listFilesByProject(
    projectId: string,
    allowedEnvironments: EnvironmentType[]
  ): Promise<EnvFileMeta[]>;
  findFileById(fileId: string, projectId: string): Promise<EnvFileMeta | null>;
  findFileByPath(
    projectId: string,
    environment: EnvironmentType,
    folderPath: string,
    fileName: string
  ): Promise<EnvFileMeta | null>;
  createFile(environmentId: string, folderPath: string, fileName: string): Promise<string>;
  deleteFile(fileId: string): Promise<void>;
}

export interface EnvVersionRepository {
  createVersionSnapshot(input: {
    envFileId: string;
    versionNumber: number;
    encryptedSnapshot: string;
    iv: string;
    authTag: string;
    createdBy: string | null;
  }): Promise<void>;
  listVersions(envFileId: string): Promise<StoredVersionSnapshot[]>;
  findVersion(envFileId: string, versionNumber: number): Promise<StoredVersionSnapshot | null>;
}
