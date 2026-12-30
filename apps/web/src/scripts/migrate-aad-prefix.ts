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

async function migrateLegacyAadContexts(): Promise<void> {
  const masterKey = process.env.ENV_GUARD_MASTER_KEY?.trim();
  if (!masterKey) {
    throw new Error("ENV_GUARD_MASTER_KEY is required");
  }
  const cipher = new HkdfAesGcmCipher(masterKey);
  const pool = createDatabasePool();
  const db = createDatabaseClient(pool);

  try {
    const variableRows = await db
      .select({ variable: envVariables, projectId: environments.projectId })
      .from(envVariables)
      .innerJoin(envFiles, eq(envVariables.envFileId, envFiles.id))
      .innerJoin(environments, eq(envFiles.environmentId, environments.id));

    for (const { variable, projectId } of variableRows) {
      const payload = {
        ciphertext: variable.encryptedValue,
        iv: variable.iv,
        authTag: variable.authTag
      };
      const prefixed = `var:${variable.envFileId}:${variable.key}`;
      const legacy = `${variable.envFileId}:${variable.key}`;
      try {
        cipher.decryptSecret(payload, projectId, prefixed);
        continue;
      } catch {
        const plainValue = cipher.decryptSecret(payload, projectId, legacy);
        const reencrypted = cipher.encryptSecret(plainValue, projectId, prefixed);
        await db
          .update(envVariables)
          .set({
            encryptedValue: reencrypted.ciphertext,
            iv: reencrypted.iv,
            authTag: reencrypted.authTag
          })
          .where(eq(envVariables.id, variable.id));
      }
    }

    const snapshotRows = await db
      .select({ snapshot: envFileVersions, projectId: environments.projectId })
      .from(envFileVersions)
      .innerJoin(envFiles, eq(envFileVersions.envFileId, envFiles.id))
      .innerJoin(environments, eq(envFiles.environmentId, environments.id));

    for (const { snapshot, projectId } of snapshotRows) {
      const payload = {
        ciphertext: snapshot.encryptedSnapshot,
        iv: snapshot.iv,
        authTag: snapshot.authTag
      };
      const prefixed = `snap:${snapshot.envFileId}:v${snapshot.versionNumber}`;
      const legacy = `${snapshot.envFileId}:v${snapshot.versionNumber}`;
      try {
        cipher.decryptSecret(payload, projectId, prefixed);
        continue;
      } catch {
        const plainJson = cipher.decryptSecret(payload, projectId, legacy);
        const reencrypted = cipher.encryptSecret(plainJson, projectId, prefixed);
        await db
          .update(envFileVersions)
          .set({
            encryptedSnapshot: reencrypted.ciphertext,
            iv: reencrypted.iv,
            authTag: reencrypted.authTag
          })
          .where(eq(envFileVersions.id, snapshot.id));
      }
    }
  } finally {
    await pool.end();
  }
}

migrateLegacyAadContexts().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
