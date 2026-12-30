import { Sha256TokenGenerator } from "@env-guard/crypto";
import { describe, expect, it } from "vitest";
import { ConflictError, ForbiddenError, RateLimitedError } from "@/shared/errors/app-error";
import { SlidingWindowRateLimiter } from "@/shared/security/rate-limiter";
import { AuthService } from "@/slices/auth/auth.service";
import { SessionIssuerService } from "@/slices/auth/session-issuer.service";
import { FakeAuditRepository, FakePasswordHasher, InMemoryAuthRepository } from "./test-fakes";

export function createAuthHarness(allowOpenRegistration = true) {
  const authRepo = new InMemoryAuthRepository();
  const hasher = new FakePasswordHasher();
  const issuer = new SessionIssuerService(authRepo, new Sha256TokenGenerator(), 3_600_000);
  const service = new AuthService(
    authRepo,
    hasher,
    issuer,
    new SlidingWindowRateLimiter(5, 60_000),
    new SlidingWindowRateLimiter(20, 900_000),
    new SlidingWindowRateLimiter(5, 60_000),
    new FakeAuditRepository(),
    allowOpenRegistration
  );
  return { service, hasher };
}

describe("AuthService registration hardening", () => {
  it("promotes first user to ADMIN, enforces ALLOW_REGISTRATION, and limits /register by IP", async () => {
    const closed = createAuthHarness(false);
    const admin = await closed.service.registerUser(
      { name: "Admin", email: "a@env.local", password: "Password123!" },
      "direct"
    );
    expect(admin.user.globalRole).toBe("ADMIN");
    for (let i = 0; i < 4; i += 1) {
      await expect(
        closed.service.registerUser(
          { name: "Bot", email: `b${i}@env.local`, password: "Password123!" },
          "direct"
        )
      ).rejects.toThrow(ForbiddenError);
    }
    await expect(
      closed.service.registerUser(
        { name: "Bot", email: "b99@env.local", password: "Password123!" },
        "direct"
      )
    ).rejects.toThrow(RateLimitedError);

    const open = createAuthHarness(true);
    await open.service.registerUser(
      { name: "A", email: "a@env.local", password: "Password123!" },
      "10.0.0.1"
    );
    const dev = await open.service.registerUser(
      { name: "D", email: "d@env.local", password: "Password123!" },
      "10.0.0.2"
    );
    expect(dev.user.globalRole).toBe("DEVELOPER");
    await expect(
      open.service.registerUser(
        { name: "Dup", email: "a@env.local", password: "Password123!" },
        "10.0.0.3"
      )
    ).rejects.toThrow(ConflictError);
  });
});
