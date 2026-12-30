import { describe, expect, it } from "vitest";
import { RateLimitedError, UnauthorizedError } from "@/shared/errors/app-error";
import { resolveClientIpFromHeaders } from "@/shared/http/client-ip";
import { createAuthHarness } from "./auth.service.test";

describe("Trusted proxy IP extraction and dual login rate limiting", () => {
  it("ignores spoofed X-Forwarded-For unless TRUST_PROXY=true and selects rightmost trusted hop", () => {
    const spoofed = new Headers({ "x-forwarded-for": "1.1.1.1, 2.2.2.2, 3.3.3.3" });
    expect(resolveClientIpFromHeaders(spoofed, false, 1)).toBe("direct");
    expect(resolveClientIpFromHeaders(spoofed, true, 1)).toBe("3.3.3.3");
    expect(resolveClientIpFromHeaders(spoofed, true, 2)).toBe("2.2.2.2");
  });

  it("blocks 30 wrong logins for the same email with rotating X-Forwarded-For headers (429)", async () => {
    const { service, hasher } = createAuthHarness(true);
    await service.registerUser(
      { name: "User", email: "victim@env.local", password: "ValidPassword1!" },
      "10.0.0.1"
    );
    await expect(
      service.authenticateUser({ email: "ghost@env.local", password: "x" }, "10.0.0.2")
    ).rejects.toThrow(UnauthorizedError);
    expect(hasher.verifyCallCount).toBe(1);

    let rateLimitedCount = 0;
    for (let attempt = 0; attempt < 30; attempt += 1) {
      const rotatingIp = resolveClientIpFromHeaders(
        new Headers({ "x-forwarded-for": `198.51.100.${attempt + 1}` }),
        true,
        1
      );
      try {
        await service.authenticateUser(
          { email: "victim@env.local", password: "wrong" },
          rotatingIp
        );
      } catch (error) {
        if (error instanceof RateLimitedError) {
          rateLimitedCount += 1;
        }
      }
    }
    expect(rateLimitedCount).toBe(10);
  });
});
