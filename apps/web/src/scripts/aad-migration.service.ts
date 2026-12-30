import type { EncryptedPayload, EnvelopeCipher } from "@env-guard/crypto";

export interface MigratableVariableRow {
  id: string;
  projectId: string;
  envFileId: string;
  key: string;
  encryptedValue: string;
  iv: string;
  authTag: string;
}

export interface MigratableSnapshotRow {
  id: string;
  projectId: string;
  envFileId: string;
  versionNumber: number;
  encryptedSnapshot: string;
  iv: string;
  authTag: string;
}

export interface AadMigrationTx {
  listVariables(): Promise<MigratableVariableRow[]>;
  updateVariable(id: string, payload: EncryptedPayload): Promise<void>;
  listSnapshots(): Promise<MigratableSnapshotRow[]>;
  updateSnapshot(id: string, payload: EncryptedPayload): Promise<void>;
}

export interface AadMigrationStore {
  withTransaction<T>(work: (tx: AadMigrationTx) => Promise<T>): Promise<T>;
}

export interface AadMigrationResult {
  migratedVariables: number;
  skippedVariables: number;
  migratedSnapshots: number;
  skippedSnapshots: number;
}

export function migrateLegacyAadStore(
  cipher: EnvelopeCipher,
  store: AadMigrationStore
): Promise<AadMigrationResult> {
  return store.withTransaction(async (tx) => {
    let migratedVariables = 0;
    let skippedVariables = 0;
    let migratedSnapshots = 0;
    let skippedSnapshots = 0;

    for (const row of await tx.listVariables()) {
      const payload = { ciphertext: row.encryptedValue, iv: row.iv, authTag: row.authTag };
      const prefixed = `var:${row.envFileId}:${row.key}`;
      const legacy = `${row.envFileId}:${row.key}`;
      try {
        cipher.decryptSecret(payload, row.projectId, prefixed);
        skippedVariables += 1;
      } catch {
        const plainValue = cipher.decryptSecret(payload, row.projectId, legacy);
        const reencrypted = cipher.encryptSecret(plainValue, row.projectId, prefixed);
        await tx.updateVariable(row.id, reencrypted);
        migratedVariables += 1;
      }
    }

    for (const row of await tx.listSnapshots()) {
      const payload = { ciphertext: row.encryptedSnapshot, iv: row.iv, authTag: row.authTag };
      const prefixed = `snap:${row.envFileId}:v${row.versionNumber}`;
      const legacy = `${row.envFileId}:v${row.versionNumber}`;
      try {
        cipher.decryptSecret(payload, row.projectId, prefixed);
        skippedSnapshots += 1;
      } catch {
        const plainJson = cipher.decryptSecret(payload, row.projectId, legacy);
        const reencrypted = cipher.encryptSecret(plainJson, row.projectId, prefixed);
        await tx.updateSnapshot(row.id, reencrypted);
        migratedSnapshots += 1;
      }
    }

    return { migratedVariables, skippedVariables, migratedSnapshots, skippedSnapshots };
  });
}
