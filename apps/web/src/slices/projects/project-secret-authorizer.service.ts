import type { PasswordHasher } from "@env-guard/crypto";
import { UnauthorizedError } from "@/shared/errors/app-error";
import type { RateLimiter } from "@/shared/security/rate-limiter";
import type { AuthRepository } from "@/slices/auth/auth.repository";
import type { ProjectUnlockGuardService } from "./project-unlock-guard.service";

export class ProjectSecretAuthorizer {
  constructor(
    private readonly unlockGuard: ProjectUnlockGuardService,
    private readonly authRepository: AuthRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly unlockRateLimiter: RateLimiter
  ) {}

  async assertAuthorized(
    actorId: string,
    projectId: string,
    unlockToken: string | null,
    password?: string
  ): Promise<void> {
    if (!password) {
      await this.unlockGuard.assertProjectUnlocked(actorId, projectId, unlockToken);
      return;
    }

    const rateKey = `unlock:${actorId}`;
    this.unlockRateLimiter.assertAllowed(rateKey);
    const stored = await this.authRepository.findUserById(actorId);
    const valid = stored
      ? await this.passwordHasher.verifyPassword(password, stored.passwordHash)
      : false;
    if (!valid) {
      this.unlockRateLimiter.recordFailure(rateKey);
      throw new UnauthorizedError("Incorrect password");
    }
    this.unlockRateLimiter.resetKey(rateKey);
  }
}
