import type { DatabaseClient } from "@env-guard/db";
import { envFiles, envFileVersions, envVariables, eq } from "@env-guard/db";
import type { EncryptedVariableWrite, StoredEncryptedVariable } from "./env-files.repository";
import type { EnvVariablesRepository, SnapshotWriteInput } from "./env-variables.repository";

export class DrizzleEnvVariablesRepository implements EnvVariablesRepository {
  constructor(private readonly db: DatabaseClient) {}

  async listEncryptedVariables(fileId: string): Promise<StoredEncryptedVariable[]> {
    return this.db.select().from(envVariables).where(eq(envVariables.envFileId, fileId));
  }

  async replaceVariablesWithSnapshot(
    fileId: string,
    variables: EncryptedVariableWrite[],
    snapshot: SnapshotWriteInput
  ): Promise<void> {
    await this.db.transaction(async (tx) => {
      await tx.delete(envVariables).where(eq(envVariables.envFileId, fileId));
      if (variables.length > 0) {
        await tx
          .insert(envVariables)
          .values(variables.map((item) => ({ ...item, envFileId: fileId })));
      }
      await tx
        .update(envFiles)
        .set({ currentVersion: snapshot.versionNumber, updatedAt: new Date() })
        .where(eq(envFiles.id, fileId));
      await tx.insert(envFileVersions).values({
        envFileId: fileId,
        versionNumber: snapshot.versionNumber,
        encryptedSnapshot: snapshot.encryptedSnapshot,
        iv: snapshot.iv,
        authTag: snapshot.authTag,
        createdBy: snapshot.createdBy
      });
    });
  }
}
