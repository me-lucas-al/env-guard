import type { DatabaseClient } from "@env-guard/db";
import { and, desc, eq, projectMembers, projects } from "@env-guard/db";
import {
  ALL_ENVIRONMENTS,
  countProjectEnvFiles,
  seedProjectDefaults
} from "./projects-count.query";
import type {
  ProjectEntity,
  ProjectMembership,
  ProjectRepository,
  ProjectSummary
} from "./projects.repository";

export class DrizzleProjectRepository implements ProjectRepository {
  constructor(private readonly db: DatabaseClient) {}

  async listProjectsForUser(userId: string, isAdmin: boolean): Promise<ProjectSummary[]> {
    const projectRows = isAdmin
      ? await this.db.select().from(projects).orderBy(desc(projects.createdAt))
      : await this.db
          .select({ project: projects })
          .from(projects)
          .innerJoin(projectMembers, eq(projectMembers.projectId, projects.id))
          .where(eq(projectMembers.userId, userId))
          .orderBy(desc(projects.createdAt))
          .then((rows) => rows.map((row) => row.project));

    return Promise.all(
      projectRows.map(async (item) => {
        const membership = await this.findMembership(item.id, userId);
        const envFileCount = await countProjectEnvFiles(this.db, item.id);
        return {
          id: item.id,
          name: item.name,
          slug: item.slug,
          description: item.description,
          ownerId: item.ownerId,
          role: isAdmin ? "ADMIN" : (membership?.role ?? "VIEWER"),
          allowedEnvironments: isAdmin ? ALL_ENVIRONMENTS : (membership?.allowedEnvironments ?? []),
          envFileCount,
          createdAt: item.createdAt.toISOString()
        };
      })
    );
  }

  async findBySlug(slug: string): Promise<ProjectEntity | null> {
    const [row] = await this.db.select().from(projects).where(eq(projects.slug, slug)).limit(1);
    return row ?? null;
  }

  async findById(projectId: string): Promise<ProjectEntity | null> {
    const [row] = await this.db.select().from(projects).where(eq(projects.id, projectId)).limit(1);
    return row ?? null;
  }

  async findMembership(projectId: string, userId: string): Promise<ProjectMembership | null> {
    const [row] = await this.db
      .select({
        role: projectMembers.role,
        allowedEnvironments: projectMembers.allowedEnvironments
      })
      .from(projectMembers)
      .where(and(eq(projectMembers.projectId, projectId), eq(projectMembers.userId, userId)))
      .limit(1);
    return row ?? null;
  }

  async createProjectWithDefaults(input: {
    name: string;
    slug: string;
    description: string;
    ownerId: string;
  }): Promise<ProjectEntity> {
    const [created] = await this.db.insert(projects).values(input).returning();
    if (!created) {
      throw new Error("Failed to create project");
    }
    await seedProjectDefaults(this.db, created.id, input.ownerId);
    return created;
  }

  async updateProject(
    projectId: string,
    input: { name?: string; description?: string }
  ): Promise<ProjectEntity | null> {
    const [updated] = await this.db
      .update(projects)
      .set(input)
      .where(eq(projects.id, projectId))
      .returning();
    return updated ?? null;
  }

  async deleteProject(projectId: string): Promise<void> {
    await this.db.delete(projects).where(eq(projects.id, projectId));
  }
}
