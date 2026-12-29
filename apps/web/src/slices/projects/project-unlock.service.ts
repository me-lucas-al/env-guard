import type { PasswordHasher, TokenGenerator } from "@env-guard/crypto";
import { UnauthorizedError } from "@/shared/errors/app-error";
import type { RateLimiter } from "@/shared/security/rate-limiter";
import type { AuditRepository } from "@/slices/audit/audit.repository";
import type { AuthRepository, AuthUser } from "@/slices/auth/auth.repository";
import type { ProjectAccessService } from "./project-access.service";
import type { UnlockSessionRepository } from "./unlock-sessions.repository";

export interface IssuedUnlock {
  projectId: string;
  unlockToken: string;
  expiresAt: Date;
}

export class ProjectUnlockService {
  constructor(
    private readonly unlockRepository: UnlockSessionRepository,
    private readonly accessService: ProjectAccessService,
    private readonly authRepository: AuthRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokenGenerator: TokenGenerator,
    private readonly rateLimiter: RateLimiter,
    private readonly auditRepository: AuditRepository,
    private readonly unlockTtlMs: number
  ) {}

  async unlockProject(actor: AuthUser, slug: string, password: string): Promise<IssuedUnlock> {
    const { project } = await this.accessService.requireProjectAccess(actor, slug);
    const rateKey = `unlock:${actor.id}:${project.id}`;
    this.rateLimiter.assertAllowed(rateKey);

    const storedUser = await this.authRepository.findUserById(actor.id);
    const isValid = storedUser
      ? await this.passwordHasher.verifyPassword(password, storedUser.passwordHash)
      : false;

    if (!isValid) {
      this.rateLimiter.recordFailure(rateKey);
      await this.auditRepository.recordEvent({
        actorUserId: actor.id,
        projectId: project.id,
        source: "WEB",
        action: "UNLOCK_FAILED",
        metadata: { slug }
      });
      throw new UnauthorizedError("Incorrect password");
    }

    this.rateLimiter.resetKey(rateKey);
    await this.unlockRepository.deleteUnlockSessions(actor.id, project.id);

    const generated = this.tokenGenerator.generateToken("eg_unlk_");
    const expiresAt = new Date(Date.now() + this.unlockTtlMs);
    await this.unlockRepository.createUnlockSession({
      userId: actor.id,
      projectId: project.id,
      tokenHash: generated.tokenHash,
      expiresAt
    });

    await this.auditRepository.recordEvent({
      actorUserId: actor.id,
      projectId: project.id,
      source: "WEB",
      action: "PROJECT_UNLOCKED",
      metadata: { slug, expiresAt: expiresAt.toISOString() }
    });

    return { projectId: project.id, unlockToken: generated.plainToken, expiresAt };
  }

  async lockProject(actor: AuthUser, slug: string): Promise<string> {
    const { project } = await this.accessService.requireProjectAccess(actor, slug);
    await this.unlockRepository.deleteUnlockSessions(actor.id, project.id);
    await this.auditRepository.recordEvent({
      actorUserId: actor.id,
      projectId: project.id,
      source: "WEB",
      action: "PROJECT_LOCKED",
      metadata: { slug }
    });
    return project.id;
  }
}
