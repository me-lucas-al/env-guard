import { Sha256TokenGenerator } from "@env-guard/crypto";
import { describe, expect, it } from "vitest";
import { ProjectLockedError, RateLimitedError, UnauthorizedError } from "@/shared/errors/app-error";
import { SlidingWindowRateLimiter } from "@/shared/security/rate-limiter";
import { ProjectAccessService } from "@/slices/projects/project-access.service";
import { ProjectUnlockGuardService } from "@/slices/projects/project-unlock-guard.service";
import { ProjectUnlockService } from "@/slices/projects/project-unlock.service";
import type { ProjectRepository } from "@/slices/projects/projects.repository";
import { FakeAuditRepository, FakePasswordHasher, InMemoryAuthRepository } from "./test-fakes";
import { InMemoryUnlockSessionRepository } from "./unlock-test-fakes";

function buildUnlockHarness(ttlMs: number) {
  const authRepo = new InMemoryAuthRepository();
  const hasher = new FakePasswordHasher();
  const tokenGen = new Sha256TokenGenerator();
  const unlockRepo = new InMemoryUnlockSessionRepository();
  const auditRepo = new FakeAuditRepository();
  const rateLimiter = new SlidingWindowRateLimiter(5, 60_000);
  const projectRepo = {
    findBySlug: async () => ({
      id: "proj-1",
      name: "API",
      slug: "api",
      description: "",
      ownerId: "user-1"
    }),
    findMembership: async () => ({
      role: "ADMIN" as const,
      allowedEnvironments: ["development" as const]
    })
  } as unknown as ProjectRepository;
  const accessService = new ProjectAccessService(projectRepo);
  const unlockService = new ProjectUnlockService(
    unlockRepo,
    accessService,
    authRepo,
    hasher,
    tokenGen,
    rateLimiter,
    auditRepo,
    ttlMs
  );
  const guardService = new ProjectUnlockGuardService(unlockRepo, accessService, tokenGen);
  return { authRepo, unlockService, guardService };
}

describe("ProjectUnlockService and ProjectUnlockGuardService", () => {
  it("unlocks with valid password, revokes on lockProject, and rejects expired TTL with 423", async () => {
    const { authRepo, unlockService, guardService } = buildUnlockHarness(60_000);
    const actor = await authRepo.createUser({
      name: "Admin",
      email: "a@local.dev",
      passwordHash: "hash:Secret#1",
      globalRole: "ADMIN"
    });

    const issued = await unlockService.unlockProject(actor, "api", "Secret#1");
    await expect(
      guardService.assertProjectUnlocked(actor.id, "proj-1", issued.unlockToken)
    ).resolves.toBeInstanceOf(Date);

    await unlockService.lockProject(actor, "api");
    await expect(
      guardService.assertProjectUnlocked(actor.id, "proj-1", issued.unlockToken)
    ).rejects.toThrow(ProjectLockedError);

    const expiredHarness = buildUnlockHarness(-1000);
    const actor2 = await expiredHarness.authRepo.createUser({
      name: "Admin",
      email: "b@local.dev",
      passwordHash: "hash:Secret#1",
      globalRole: "ADMIN"
    });
    const expired = await expiredHarness.unlockService.unlockProject(actor2, "api", "Secret#1");
    await expect(
      expiredHarness.guardService.assertProjectUnlocked(actor2.id, "proj-1", expired.unlockToken)
    ).rejects.toThrow(ProjectLockedError);
  });

  it("rate limits unlock attempts after 5 invalid passwords with 429", async () => {
    const { authRepo, unlockService } = buildUnlockHarness(60_000);
    const actor = await authRepo.createUser({
      name: "Admin",
      email: "c@local.dev",
      passwordHash: "hash:Secret#1",
      globalRole: "ADMIN"
    });
    for (let i = 0; i < 5; i += 1) {
      await expect(unlockService.unlockProject(actor, "api", "wrong")).rejects.toThrow(
        UnauthorizedError
      );
    }
    await expect(unlockService.unlockProject(actor, "api", "Secret#1")).rejects.toThrow(
      RateLimitedError
    );
  });
});
