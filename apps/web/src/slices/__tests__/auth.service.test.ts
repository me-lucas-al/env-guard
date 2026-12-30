import { Sha256TokenGenerator } from "@env-guard/crypto";
import { describe, expect, it } from "vitest";
import {
  ConflictError,
  ForbiddenError,
  RateLimitedError,
  UnauthorizedError
} from "@/shared/errors/app-error";
import { SlidingWindowRateLimiter } from "@/shared/security/rate-limiter";
import { AuthService } from "@/slices/auth/auth.service";
import { SessionIssuerService } from "@/slices/auth/session-issuer.service";
import { FakeAuditRepository, FakePasswordHasher, InMemoryAuthRepository } from "./test-fakes";

function createAuthHarness(allowOpenRegistration = true) {
  const authRepo = new InMemoryAuthRepository();
  const hasher = new FakePasswordHasher();
  const issuer = new SessionIssuerService(authRepo, new Sha256TokenGenerator(), 3_600_000);
  const service = new AuthService(
    authRepo,
    hasher,
    issuer,
    new SlidingWindowRateLimiter(5, 60_000),
    new SlidingWindowRateLimiter(5, 60_000),
    new FakeAuditRepository(),
    allowOpenRegistration
  );
  return { service, hasher };
}

describe("AuthService", () => {
  it("promotes first user to ADMIN, enforces ALLOW_REGISTRATION, and limits /register by IP", async () => {
    const closed = createAuthHarness(false);
    const admin = await closed.service.registerUser(
      { name: "Admin", email: "a@env.local", password: "Password123!" },
      "192.0.2.9"
    );
    expect(admin.user.globalRole).toBe("ADMIN");
    for (let i = 0; i < 4; i += 1) {
      await expect(
        closed.service.registerUser(
          { name: "Bot", email: `b${i}@env.local`, password: "Password123!" },
          "192.0.2.9"
        )
      ).rejects.toThrow(ForbiddenError);
    }
    await expect(
      closed.service.registerUser(
        { name: "Bot", email: "b99@env.local", password: "Password123!" },
        "192.0.2.9"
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

  it("keys login rate limit by IP + email and runs dummy Argon2 on unknown email", async () => {
    const { service, hasher } = createAuthHarness(true);
    await service.registerUser(
      { name: "User", email: "u@env.local", password: "ValidPassword1!" },
      "10.0.0.1"
    );
    await expect(
      service.authenticateUser({ email: "ghost@env.local", password: "x" }, "10.0.0.2")
    ).rejects.toThrow(UnauthorizedError);
    expect(hasher.verifyCallCount).toBe(1);

    for (let i = 0; i < 5; i += 1) {
      await expect(
        service.authenticateUser({ email: "u@env.local", password: "bad" }, "203.0.113.5")
      ).rejects.toThrow(UnauthorizedError);
    }
    await expect(
      service.authenticateUser({ email: "u@env.local", password: "ValidPassword1!" }, "203.0.113.5")
    ).rejects.toThrow(RateLimitedError);
    await expect(
      service.authenticateUser(
        { email: "u@env.local", password: "ValidPassword1!" },
        "198.51.100.7"
      )
    ).resolves.toMatchObject({ user: { email: "u@env.local" } });
  });
});
