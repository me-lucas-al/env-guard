import { afterAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import { createDatabaseClient, createDatabasePool } from "../client.js";
import {
  auditLogs,
  envFiles,
  envVariables,
  environments,
  projectUnlockSessions,
  projects,
  users
} from "../schema/index.js";

const pool = createDatabasePool(
  process.env.DATABASE_URL ?? "postgresql://envguard:envguard_dev_password@localhost:5432/env_guard"
);
const db = createDatabaseClient(pool);

afterAll(async () => {
  await pool.end();
});

describe("PostgreSQL Drizzle integration", () => {
  it("persists user, project, environment, env file, encrypted variable, unlock session and audit log", async () => {
    const suffix = Date.now().toString(36);
    const [createdUser] = await db
      .insert(users)
      .values({
        name: "Integration Admin",
        email: `int-${suffix}@envguard.local`,
        passwordHash: "$argon2id$v=19$m=65536,t=3,p=4$test",
        globalRole: "ADMIN"
      })
      .returning();

    expect(createdUser).toBeDefined();
    const userId = createdUser!.id;

    try {
      const [createdProject] = await db
        .insert(projects)
        .values({
          name: "Demo Monorepo",
          slug: `demo-${suffix}`,
          ownerId: userId
        })
        .returning();

      const [devEnv] = await db
        .insert(environments)
        .values({ projectId: createdProject!.id, type: "development" })
        .returning();

      const [file] = await db
        .insert(envFiles)
        .values({
          environmentId: devEnv!.id,
          folderPath: "apps/web",
          fileName: ".env.local"
        })
        .returning();

      await db.insert(envVariables).values({
        envFileId: file!.id,
        key: "DATABASE_URL",
        encryptedValue: "cipher",
        iv: "iv123",
        authTag: "tag123"
      });

      await db.insert(projectUnlockSessions).values({
        userId,
        projectId: createdProject!.id,
        tokenHash: `hash-${suffix}`,
        expiresAt: new Date(Date.now() + 600_000)
      });

      await db.insert(auditLogs).values({
        actorUserId: userId,
        projectId: createdProject!.id,
        source: "WEB",
        action: "PROJECT_UNLOCKED",
        metadata: { folderPath: "apps/web" }
      });

      const fetchedVars = await db
        .select()
        .from(envVariables)
        .where(eq(envVariables.envFileId, file!.id));

      expect(fetchedVars).toHaveLength(1);
      expect(fetchedVars[0]?.key).toBe("DATABASE_URL");
    } finally {
      await db.delete(projects).where(eq(projects.ownerId, userId));
      await db.delete(users).where(eq(users.id, userId));
    }
  });
});
