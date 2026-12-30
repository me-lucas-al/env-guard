import { ForbiddenError, NotFoundError, ValidationError } from "@/shared/errors/app-error";
import type { AuditRepository } from "@/slices/audit/audit.repository";
import type { AuthUser } from "@/slices/auth/auth.repository";
import type { ProjectMemberSummary, TeamRepository, TeamUserSummary } from "./team.repository";
import type { UpdateGlobalRoleInput, UpsertProjectMemberInput } from "./team.schema";

export class TeamService {
  constructor(
    private readonly teamRepository: TeamRepository,
    private readonly auditRepository: AuditRepository
  ) {}

  async listUsers(actor: AuthUser): Promise<TeamUserSummary[]> {
    if (actor.globalRole !== "ADMIN") {
      throw new ForbiddenError("Apenas administradores podem gerenciar perfis de usuários");
    }
    return this.teamRepository.listAllUsers();
  }

  async changeGlobalRole(actor: AuthUser, input: UpdateGlobalRoleInput): Promise<TeamUserSummary> {
    if (actor.globalRole !== "ADMIN") {
      throw new ForbiddenError("Apenas administradores podem alterar perfis globais");
    }
    if (actor.id === input.userId && input.globalRole !== "ADMIN") {
      const adminCount = await this.teamRepository.countAdmins();
      if (adminCount <= 1) {
        throw new ValidationError("Não é possível rebaixar o último administrador restante");
      }
    }

    const updated = await this.teamRepository.updateUserGlobalRole(input.userId, input.globalRole);
    if (!updated) {
      throw new NotFoundError("Usuário não encontrado");
    }

    await this.auditRepository.recordEvent({
      actorUserId: actor.id,
      projectId: null,
      source: "WEB",
      action: "USER_ROLE_UPDATED",
      metadata: { targetUserId: input.userId, globalRole: input.globalRole }
    });

    return updated;
  }

  async listProjectMembers(actor: AuthUser, projectId: string): Promise<ProjectMemberSummary[]> {
    if (actor.globalRole !== "ADMIN") {
      throw new ForbiddenError("Apenas administradores podem visualizar membros do projeto");
    }
    return this.teamRepository.listProjectMembers(projectId);
  }

  async assignProjectMember(
    actor: AuthUser,
    projectId: string,
    input: UpsertProjectMemberInput
  ): Promise<void> {
    if (actor.globalRole !== "ADMIN") {
      throw new ForbiddenError("Apenas administradores podem atribuir membros ao projeto");
    }
    await this.teamRepository.upsertProjectMember({
      projectId,
      userId: input.userId,
      role: input.role,
      allowedEnvironments: input.allowedEnvironments
    });
    await this.auditRepository.recordEvent({
      actorUserId: actor.id,
      projectId,
      source: "WEB",
      action: "PROJECT_MEMBER_UPDATED",
      metadata: {
        targetUserId: input.userId,
        role: input.role,
        allowedEnvironments: input.allowedEnvironments
      }
    });
  }

  async removeProjectMember(actor: AuthUser, projectId: string, userId: string): Promise<void> {
    if (actor.globalRole !== "ADMIN") {
      throw new ForbiddenError("Apenas administradores podem remover membros do projeto");
    }
    await this.teamRepository.removeProjectMember(projectId, userId);
    await this.auditRepository.recordEvent({
      actorUserId: actor.id,
      projectId,
      source: "WEB",
      action: "PROJECT_MEMBER_REMOVED",
      metadata: { targetUserId: userId }
    });
  }
}
