import { afterAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import {
  envFiles,
  envFileVersions,
  envVariables,
  environments,
  projects
} from "../schema/index.js";
import { cleanupTestUser, createTestUserAndProject, openTestDatabase } from "./test-db.js";

const { pool, db } = openTestDatabase();

afterAll(async () => {
  await pool.end();
});

describe("PostgreSQL core schema and unique constraints", () => {
  it("persists env files, encrypted variables, version snapshots and enforces uniqueness", async () => {
    const { userId, projectId, projectSlug } = await createTestUserAndProject(db, "core");
    try {
      await expect(
        db.insert(projects).values({ name: "Dup", slug: projectSlug, ownerId: userId })
      ).rejects.toThrow();

      const [devEnv] = await db
        .insert(environments)
        .values({ projectId, type: "development" })
        .returning();

      const [file] = await db
        .insert(envFiles)
        .values({ environmentId: devEnv!.id, folderPath: "apps/web", fileName: ".env.local" })
        .returning();

      await expect(
        db
          .insert(envFiles)
          .values({ environmentId: devEnv!.id, folderPath: "apps/web", fileName: ".env.local" })
      ).rejects.toThrow();

      await db.insert(envVariables).values({
        envFileId: file!.id,
        key: "DATABASE_URL",
        encryptedValue: "cipher",
        iv: "iv123",
        authTag: "tag123"
      });

      await db.insert(envFileVersions).values([
        {
          envFileId: file!.id,
          versionNumber: 1,
          encryptedSnapshot: "snap-v1",
          iv: "iv-v1",
          authTag: "tag-v1",
          createdBy: userId
        },
        {
          envFileId: file!.id,
          versionNumber: 2,
          encryptedSnapshot: "snap-v2",
          iv: "iv-v2",
          authTag: "tag-v2",
          createdBy: userId
        }
      ]);

      const snapshots = await db
        .select()
        .from(envFileVersions)
        .where(eq(envFileVersions.envFileId, file!.id));
      expect(snapshots).toHaveLength(2);
    } finally {
      await cleanupTestUser(db, userId);
    }
  });
});
