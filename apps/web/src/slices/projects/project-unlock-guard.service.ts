import type { TokenGenerator } from "@env-guard/crypto";
import { ProjectLockedError } from "@/shared/errors/app-error";
import type { AuthUser } from "@/slices/auth/auth.repository";
import type { ProjectAccessService } from "./project-access.service";
import type { UnlockSessionRepository } from "./unlock-sessions.repository";

export interface UnlockStatus {
  unlocked: boolean;
  projectId: string;
  expiresAt: string | null;
}

export class ProjectUnlockGuardService {
  constructor(
    private readonly unlockRepository: UnlockSessionRepository,
    private readonly accessService: ProjectAccessService,
    private readonly tokenGenerator: TokenGenerator
  ) {}

  async getUnlockStatus(
    actor: AuthUser,
    slug: string,
    unlockToken: string | null
  ): Promise<UnlockStatus> {
    const { project } = await this.accessService.requireProjectAccess(actor, slug);
    if (!unlockToken) {
      return { unlocked: false, projectId: project.id, expiresAt: null };
    }
    const tokenHash = this.tokenGenerator.hashToken(unlockToken);
    const session = await this.unlockRepository.findValidUnlockSession(
      actor.id,
      project.id,
      tokenHash,
      new Date()
    );
    return {
      unlocked: session !== null,
      projectId: project.id,
      expiresAt: session ? session.expiresAt.toISOString() : null
    };
  }

  async assertProjectUnlocked(
    actorId: string,
    projectId: string,
    unlockToken: string | null
  ): Promise<Date> {
    if (!unlockToken) {
      throw new ProjectLockedError();
    }
    const tokenHash = this.tokenGenerator.hashToken(unlockToken);
    const session = await this.unlockRepository.findValidUnlockSession(
      actorId,
      projectId,
      tokenHash,
      new Date()
    );
    if (!session) {
      throw new ProjectLockedError();
    }
    return session.expiresAt;
  }
}
