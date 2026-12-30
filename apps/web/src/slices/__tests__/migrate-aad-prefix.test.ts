import { HkdfAesGcmCipher } from "@env-guard/crypto";
import { describe, expect, it } from "vitest";
import type {
  AadMigrationStore,
  MigratableSnapshotRow,
  MigratableVariableRow
} from "@/scripts/aad-migration.service";
import { migrateLegacyAadStore } from "@/scripts/aad-migration.service";
import { EnvCryptoMapper } from "@/slices/env-files/env-crypto-mapper";

const KEY = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

describe("migrateLegacyAadStore", () => {
  it("re-encrypts legacy AAD rows transactionally and is idempotent on repeat runs", async () => {
    const cipher = new HkdfAesGcmCipher(KEY);
    const legacyVar = cipher.encryptSecret("db-secret", "proj-1", "file-1:DATABASE_URL");
    const legacySnap = cipher.encryptSecret(
      JSON.stringify([{ key: "DATABASE_URL", value: "db-secret" }]),
      "proj-1",
      "file-1:v1"
    );

    const variables: MigratableVariableRow[] = [
      {
        id: "v1",
        projectId: "proj-1",
        envFileId: "file-1",
        key: "DATABASE_URL",
        encryptedValue: legacyVar.ciphertext,
        iv: legacyVar.iv,
        authTag: legacyVar.authTag
      }
    ];
    const snapshots: MigratableSnapshotRow[] = [
      {
        id: "s1",
        projectId: "proj-1",
        envFileId: "file-1",
        versionNumber: 1,
        encryptedSnapshot: legacySnap.ciphertext,
        iv: legacySnap.iv,
        authTag: legacySnap.authTag
      }
    ];
    let transactionCount = 0;

    const store: AadMigrationStore = {
      withTransaction: async (work) => {
        transactionCount += 1;
        return work({
          listVariables: async () => variables,
          updateVariable: async (id, payload) => {
            const target = variables.find((item) => item.id === id)!;
            target.encryptedValue = payload.ciphertext;
            target.iv = payload.iv;
            target.authTag = payload.authTag;
          },
          listSnapshots: async () => snapshots,
          updateSnapshot: async (id, payload) => {
            const target = snapshots.find((item) => item.id === id)!;
            target.encryptedSnapshot = payload.ciphertext;
            target.iv = payload.iv;
            target.authTag = payload.authTag;
          }
        });
      }
    };

    const firstRun = await migrateLegacyAadStore(cipher, store);
    expect(firstRun).toEqual({
      migratedVariables: 1,
      skippedVariables: 0,
      migratedSnapshots: 1,
      skippedSnapshots: 0
    });

    const mapper = new EnvCryptoMapper(cipher);
    expect(
      mapper.decryptVariables("proj-1", "file-1", [{ ...variables[0]!, description: "" }])[0]?.value
    ).toBe("db-secret");

    const secondRun = await migrateLegacyAadStore(cipher, store);
    expect(secondRun).toEqual({
      migratedVariables: 0,
      skippedVariables: 1,
      migratedSnapshots: 0,
      skippedSnapshots: 1
    });
    expect(transactionCount).toBe(2);
  });
});
