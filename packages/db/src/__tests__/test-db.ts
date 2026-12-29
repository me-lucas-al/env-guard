import { eq } from "drizzle-orm";
import { createDatabaseClient, createDatabasePool } from "../client.js";
import { projects, users } from "../schema/index.js";

export function openTestDatabase() {
  const pool = createDatabasePool(
    process.env.DATABASE_URL ??
      "postgresql://envguard:envguard_dev_password@localhost:5432/env_guard"
  );
  const db = createDatabaseClient(pool);
  return { pool, db };
}

export async function createTestUserAndProject(
  db: ReturnType<typeof createDatabaseClient>,
  tag: string
) {
  const suffix = `${Date.now().toString(36)}-${tag}`;
  const [user] = await db
    .insert(users)
    .values({
      name: `Tester ${tag}`,
      email: `${suffix}@envguard.local`,
      passwordHash: "$argon2id$v=19$m=65536,t=3,p=4$test",
      globalRole: "ADMIN"
    })
    .returning();

  const [project] = await db
    .insert(projects)
    .values({ name: `Project ${tag}`, slug: `proj-${suffix}`, ownerId: user!.id })
    .returning();

  return { suffix, userId: user!.id, projectId: project!.id, projectSlug: project!.slug };
}

export async function cleanupTestUser(db: ReturnType<typeof createDatabaseClient>, userId: string) {
  await db.delete(projects).where(eq(projects.ownerId, userId));
  await db.delete(users).where(eq(users.id, userId));
}
