import type { EnvironmentType, ProjectRole } from "@env-guard/db";
import { ForbiddenError, NotFoundError } from "@/shared/errors/app-error";
import type { AuthUser } from "@/slices/auth/auth.repository";
import type { ProjectEntity, ProjectRepository } from "./projects.repository";

const ALL_ENVIRONMENTS: EnvironmentType[] = ["development", "staging", "production"];

export interface ResolvedProjectAccess {
  project: ProjectEntity;
  role: ProjectRole;
  allowedEnvironments: EnvironmentType[];
}

export class ProjectAccessService {
  constructor(private readonly projectRepository: ProjectRepository) {}

  async requireProjectAccess(actor: AuthUser, slug: string): Promise<ResolvedProjectAccess> {
    const project = await this.projectRepository.findBySlug(slug);
    if (!project) {
      throw new NotFoundError(`Projeto '${slug}' não encontrado`);
    }

    if (actor.globalRole === "ADMIN") {
      return { project, role: "ADMIN", allowedEnvironments: ALL_ENVIRONMENTS };
    }

    const membership = await this.projectRepository.findMembership(project.id, actor.id);
    if (!membership) {
      throw new ForbiddenError("Você não tem acesso a este projeto");
    }

    return {
      project,
      role: membership.role,
      allowedEnvironments: membership.allowedEnvironments
    };
  }

  assertEnvironmentAccess(
    access: ResolvedProjectAccess,
    environment: EnvironmentType,
    requireWrite: boolean
  ): void {
    if (!access.allowedEnvironments.includes(environment)) {
      throw new ForbiddenError(`O acesso ao ambiente '${environment}' é restrito`);
    }
    if (requireWrite && access.role === "VIEWER") {
      throw new ForbiddenError("Usuários VIEWER não podem alterar variáveis de ambiente");
    }
  }
}
