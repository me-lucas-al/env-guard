import type { EncryptedVariableWrite, StoredEncryptedVariable } from "./env-files.repository";

export interface SnapshotWriteInput {
  versionNumber: number;
  encryptedSnapshot: string;
  iv: string;
  authTag: string;
  createdBy: string | null;
}

export interface EnvVariablesRepository {
  listEncryptedVariables(fileId: string): Promise<StoredEncryptedVariable[]>;
  replaceVariablesWithSnapshot(
    fileId: string,
    variables: EncryptedVariableWrite[],
    snapshot: SnapshotWriteInput
  ): Promise<void>;
}
