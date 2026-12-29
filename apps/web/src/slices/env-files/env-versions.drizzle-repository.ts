import type { DatabaseClient } from "@env-guard/db";
import { and, desc, envFileVersions, eq, users } from "@env-guard/db";
import type { EnvVersionRepository, StoredVersionSnapshot } from "./env-files.repository";

export class DrizzleEnvVersionRepository implements EnvVersionRepository {
  constructor(private readonly db: DatabaseClient) {}

  async createVersionSnapshot(input: {
    envFileId: string;
    versionNumber: number;
    encryptedSnapshot: string;
    iv: string;
    authTag: string;
    createdBy: string | null;
  }): Promise<void> {
    await this.db.insert(envFileVersions).values(input);
  }

  async listVersions(envFileId: string): Promise<StoredVersionSnapshot[]> {
    const rows = await this.db
      .select({
        id: envFileVersions.id,
        versionNumber: envFileVersions.versionNumber,
        encryptedSnapshot: envFileVersions.encryptedSnapshot,
        iv: envFileVersions.iv,
        authTag: envFileVersions.authTag,
        createdByName: users.name,
        createdAt: envFileVersions.createdAt
      })
      .from(envFileVersions)
      .leftJoin(users, eq(envFileVersions.createdBy, users.id))
      .where(eq(envFileVersions.envFileId, envFileId))
      .orderBy(desc(envFileVersions.versionNumber));

    return rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }));
  }

  async findVersion(
    envFileId: string,
    versionNumber: number
  ): Promise<StoredVersionSnapshot | null> {
    const [row] = await this.db
      .select({
        id: envFileVersions.id,
        versionNumber: envFileVersions.versionNumber,
        encryptedSnapshot: envFileVersions.encryptedSnapshot,
        iv: envFileVersions.iv,
        authTag: envFileVersions.authTag,
        createdByName: users.name,
        createdAt: envFileVersions.createdAt
      })
      .from(envFileVersions)
      .leftJoin(users, eq(envFileVersions.createdBy, users.id))
      .where(
        and(
          eq(envFileVersions.envFileId, envFileId),
          eq(envFileVersions.versionNumber, versionNumber)
        )
      )
      .limit(1);

    if (!row) {
      return null;
    }
    return { ...row, createdAt: row.createdAt.toISOString() };
  }
}
