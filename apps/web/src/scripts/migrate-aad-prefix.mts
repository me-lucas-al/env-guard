import { HkdfAesGcmCipher } from "@env-guard/crypto";
import {
  createDatabaseClient,
  createDatabasePool,
  envFileVersions,
  envFiles,
  envVariables,
  environments,
  eq
} from "@env-guard/db";
import type { AadMigrationStore } from "./aad-migration.service";
import { migrateLegacyAadStore } from "./aad-migration.service";

async function runCliMigration(): Promise<void> {
  const masterKey = process.env.ENV_GUARD_MASTER_KEY?.trim();
  if (!masterKey) {
    throw new Error("ENV_GUARD_MASTER_KEY is required");
  }
  const cipher = new HkdfAesGcmCipher(masterKey);
  const pool = createDatabasePool();
  const db = createDatabaseClient(pool);

  const store: AadMigrationStore = {
    withTransaction: (work) =>
      db.transaction((tx) =>
        work({
          listVariables: async () => {
            const rows = await tx
              .select({ variable: envVariables, projectId: environments.projectId })
              .from(envVariables)
              .innerJoin(envFiles, eq(envVariables.envFileId, envFiles.id))
              .innerJoin(environments, eq(envFiles.environmentId, environments.id));
            return rows.map(({ variable, projectId }) => ({ ...variable, projectId }));
          },
          updateVariable: async (id, payload) => {
            await tx
              .update(envVariables)
              .set({ encryptedValue: payload.ciphertext, iv: payload.iv, authTag: payload.authTag })
              .where(eq(envVariables.id, id));
          },
          listSnapshots: async () => {
            const rows = await tx
              .select({ snapshot: envFileVersions, projectId: environments.projectId })
              .from(envFileVersions)
              .innerJoin(envFiles, eq(envFileVersions.envFileId, envFiles.id))
              .innerJoin(environments, eq(envFiles.environmentId, environments.id));
            return rows.map(({ snapshot, projectId }) => ({ ...snapshot, projectId }));
          },
          updateSnapshot: async (id, payload) => {
            await tx
              .update(envFileVersions)
              .set({
                encryptedSnapshot: payload.ciphertext,
                iv: payload.iv,
                authTag: payload.authTag
              })
              .where(eq(envFileVersions.id, id));
          }
        })
      )
  };

  try {
    const summary = await migrateLegacyAadStore(cipher, store);
    process.stdout.write(`${JSON.stringify(summary)}\n`);
  } finally {
    await pool.end();
  }
}

runCliMigration().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});
