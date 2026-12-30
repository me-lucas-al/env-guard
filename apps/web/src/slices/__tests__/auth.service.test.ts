import { Sha256TokenGenerator } from "@env-guard/crypto";
import { describe, expect, it } from "vitest";
import { ConflictError, RateLimitedError, UnauthorizedError } from "@/shared/errors/app-error";
import { SlidingWindowRateLimiter } from "@/shared/security/rate-limiter";
import { AuthService } from "@/slices/auth/auth.service";
import { SessionIssuerService } from "@/slices/auth/session-issuer.service";
import { FakeAuditRepository, FakePasswordHasher, InMemoryAuthRepository } from "./test-fakes";

function createAuthHarness() {
  const authRepo = new InMemoryAuthRepository();
  const hasher = new FakePasswordHasher();
  const tokenGen = new Sha256TokenGenerator();
  const rateLimiter = new SlidingWindowRateLimiter(5, 60_000);
  const auditRepo = new FakeAuditRepository();
  const issuer = new SessionIssuerService(authRepo, tokenGen, 3_600_000);
  const service = new AuthService(authRepo, hasher, issuer, rateLimiter, auditRepo);
  return { service, hasher, auditRepo };
}

describe("AuthService", () => {
  it("promotes first user to ADMIN, assigns DEVELOPER to next, and rejects duplicate email", async () => {
    const { service } = createAuthHarness();
    const first = await service.registerUser({
      name: "Admin One",
      email: "admin@envguard.local",
      password: "Password123!"
    });
    const second = await service.registerUser({
      name: "Dev Two",
      email: "dev@envguard.local",
      password: "Password123!"
    });

    expect(first.user.globalRole).toBe("ADMIN");
    expect(second.user.globalRole).toBe("DEVELOPER");
    await expect(
      service.registerUser({
        name: "Dup",
        email: "admin@envguard.local",
        password: "Password123!"
      })
    ).rejects.toThrow(ConflictError);
  });

  it("runs Argon2 verify against dummy hash for unknown email to prevent enumeration", async () => {
    const { service, hasher } = createAuthHarness();
    await expect(
      service.authenticateUser({ email: "ghost@envguard.local", password: "any-password" })
    ).rejects.toThrow(UnauthorizedError);

    expect(hasher.verifyCallCount).toBe(1);
  });

  it("rate limits login after 5 consecutive failures with HTTP 429", async () => {
    const { service } = createAuthHarness();
    await service.registerUser({
      name: "User",
      email: "user@envguard.local",
      password: "ValidPassword1!"
    });

    for (let attempt = 0; attempt < 5; attempt += 1) {
      await expect(
        service.authenticateUser({ email: "user@envguard.local", password: "wrong" })
      ).rejects.toThrow(UnauthorizedError);
    }
    await expect(
      service.authenticateUser({ email: "user@envguard.local", password: "ValidPassword1!" })
    ).rejects.toThrow(RateLimitedError);
  });
});
