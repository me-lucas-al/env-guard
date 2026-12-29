import type { DatabaseClient, EnvironmentType } from "@env-guard/db";
import { and, envFiles, envVariables, environments, eq, inArray, sql } from "@env-guard/db";
import type { EnvFileMeta, EnvFileRepository } from "./env-files.repository";

export class DrizzleEnvFileRepository implements EnvFileRepository {
  constructor(private readonly db: DatabaseClient) {}

  async findEnvironmentId(projectId: string, type: EnvironmentType): Promise<string | null> {
    const [row] = await this.db
      .select({ id: environments.id })
      .from(environments)
      .where(and(eq(environments.projectId, projectId), eq(environments.type, type)))
      .limit(1);
    return row?.id ?? null;
  }

  async listFilesByProject(
    projectId: string,
    allowedEnvironments: EnvironmentType[]
  ): Promise<EnvFileMeta[]> {
    if (allowedEnvironments.length === 0) {
      return [];
    }
    const rows = await this.db
      .select({
        id: envFiles.id,
        projectId: environments.projectId,
        environmentId: envFiles.environmentId,
        environment: environments.type,
        folderPath: envFiles.folderPath,
        fileName: envFiles.fileName,
        currentVersion: envFiles.currentVersion,
        updatedAt: envFiles.updatedAt,
        variableCount: sql<number>`count(${envVariables.id})::int`
      })
      .from(envFiles)
      .innerJoin(environments, eq(envFiles.environmentId, environments.id))
      .leftJoin(envVariables, eq(envVariables.envFileId, envFiles.id))
      .where(
        and(eq(environments.projectId, projectId), inArray(environments.type, allowedEnvironments))
      )
      .groupBy(envFiles.id, environments.projectId, environments.type);

    return rows.map((row) => ({ ...row, updatedAt: row.updatedAt.toISOString() }));
  }

  async findFileById(fileId: string, projectId: string): Promise<EnvFileMeta | null> {
    const all = await this.listFilesByProject(projectId, ["development", "staging", "production"]);
    return all.find((item) => item.id === fileId) ?? null;
  }

  async findFileByPath(
    projectId: string,
    environment: EnvironmentType,
    folderPath: string,
    fileName: string
  ): Promise<EnvFileMeta | null> {
    const files = await this.listFilesByProject(projectId, [environment]);
    return (
      files.find((item) => item.folderPath === folderPath && item.fileName === fileName) ?? null
    );
  }

  async createFile(environmentId: string, folderPath: string, fileName: string): Promise<string> {
    const [created] = await this.db
      .insert(envFiles)
      .values({ environmentId, folderPath, fileName, currentVersion: 1 })
      .returning({ id: envFiles.id });
    if (!created) {
      throw new Error("Failed to create env file");
    }
    return created.id;
  }

  async deleteFile(fileId: string): Promise<void> {
    await this.db.delete(envFiles).where(eq(envFiles.id, fileId));
  }
}
