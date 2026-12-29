import type { EnvironmentType, ProjectRole } from "@env-guard/db";

export interface ProjectSummary {
  id: string;
  name: string;
  slug: string;
  description: string;
  ownerId: string;
  role: ProjectRole;
  allowedEnvironments: EnvironmentType[];
  envFileCount: number;
  createdAt: string;
}

export interface ProjectEntity {
  id: string;
  name: string;
  slug: string;
  description: string;
  ownerId: string;
}

export interface ProjectMembership {
  role: ProjectRole;
  allowedEnvironments: EnvironmentType[];
}

export interface ProjectRepository {
  listProjectsForUser(userId: string, isAdmin: boolean): Promise<ProjectSummary[]>;
  findBySlug(slug: string): Promise<ProjectEntity | null>;
  findById(projectId: string): Promise<ProjectEntity | null>;
  findMembership(projectId: string, userId: string): Promise<ProjectMembership | null>;
  createProjectWithDefaults(input: {
    name: string;
    slug: string;
    description: string;
    ownerId: string;
  }): Promise<ProjectEntity>;
  updateProject(
    projectId: string,
    input: { name?: string; description?: string }
  ): Promise<ProjectEntity | null>;
  deleteProject(projectId: string): Promise<void>;
}
