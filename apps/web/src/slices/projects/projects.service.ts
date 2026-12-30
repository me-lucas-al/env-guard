import { ConflictError, ForbiddenError } from "@/shared/errors/app-error";
import type { AuditRepository } from "@/slices/audit/audit.repository";
import type { AuthUser } from "@/slices/auth/auth.repository";
import type { ProjectAccessService } from "./project-access.service";
import type { ProjectSecretAuthorizer } from "./project-secret-authorizer.service";
import type { ProjectEntity, ProjectRepository, ProjectSummary } from "./projects.repository";
import type { CreateProjectInput, UpdateProjectInput } from "./projects.schema";

export class ProjectsService {
  constructor(
    private readonly projectRepository: ProjectRepository,
    private readonly accessService: ProjectAccessService,
    private readonly auditRepository: AuditRepository,
    private readonly secretAuthorizer?: ProjectSecretAuthorizer
  ) {}

  async listProjects(actor: AuthUser): Promise<ProjectSummary[]> {
    return this.projectRepository.listProjectsForUser(actor.id, actor.globalRole === "ADMIN");
  }

  async createProject(actor: AuthUser, input: CreateProjectInput): Promise<ProjectEntity> {
    if (actor.globalRole === "VIEWER") {
      throw new ForbiddenError("Usuários VIEWER não podem criar projetos");
    }

    const existing = await this.projectRepository.findBySlug(input.slug);
    if (existing) {
      throw new ConflictError(`O slug de projeto '${input.slug}' já existe`);
    }

    const created = await this.projectRepository.createProjectWithDefaults({
      name: input.name,
      slug: input.slug,
      description: input.description ?? "",
      ownerId: actor.id
    });

    await this.auditRepository.recordEvent({
      actorUserId: actor.id,
      projectId: created.id,
      source: "WEB",
      action: "PROJECT_CREATED",
      metadata: { slug: created.slug }
    });

    return created;
  }

  async updateProject(
    actor: AuthUser,
    slug: string,
    input: UpdateProjectInput
  ): Promise<ProjectEntity> {
    const access = await this.accessService.requireProjectAccess(actor, slug);
    if (access.role !== "ADMIN") {
      throw new ForbiddenError("Apenas administradores do projeto podem alterar configurações");
    }
    const updated = await this.projectRepository.updateProject(access.project.id, input);
    if (!updated) {
      throw new ForbiddenError("Não foi possível atualizar o projeto");
    }
    await this.auditRepository.recordEvent({
      actorUserId: actor.id,
      projectId: access.project.id,
      source: "WEB",
      action: "PROJECT_UPDATED",
      metadata: { slug }
    });
    return updated;
  }

  async deleteProject(
    actor: AuthUser,
    slug: string,
    unlockToken: string | null = null,
    password?: string
  ): Promise<void> {
    const access = await this.accessService.requireProjectAccess(actor, slug);
    if (access.role !== "ADMIN") {
      throw new ForbiddenError("Apenas administradores do projeto podem excluir um projeto");
    }
    if (this.secretAuthorizer) {
      await this.secretAuthorizer.assertAuthorized(
        actor.id,
        access.project.id,
        unlockToken,
        password
      );
    }
    await this.auditRepository.recordEvent({
      actorUserId: actor.id,
      projectId: access.project.id,
      source: "WEB",
      action: "PROJECT_DELETED",
      metadata: { slug }
    });
    await this.projectRepository.deleteProject(access.project.id);
  }
}
