import type { DatabaseClient, EnvironmentType } from "@env-guard/db";
import { envFiles, environments, eq, projectMembers, sql } from "@env-guard/db";

export const ALL_ENVIRONMENTS: EnvironmentType[] = ["development", "staging", "production"];

export async function countProjectEnvFiles(db: DatabaseClient, projectId: string): Promise<number> {
  const [row] = await db
    .select({ count: sql<number>`count(${envFiles.id})::int` })
    .from(environments)
    .leftJoin(envFiles, eq(envFiles.environmentId, environments.id))
    .where(eq(environments.projectId, projectId));
  return row?.count ?? 0;
}

export async function seedProjectDefaults(
  db: DatabaseClient,
  projectId: string,
  ownerId: string
): Promise<void> {
  await db.insert(environments).values(ALL_ENVIRONMENTS.map((type) => ({ projectId, type })));
  await db.insert(projectMembers).values({
    projectId,
    userId: ownerId,
    role: "ADMIN",
    allowedEnvironments: ALL_ENVIRONMENTS
  });
}
