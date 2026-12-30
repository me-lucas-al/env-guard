import { Sha256TokenGenerator } from "@env-guard/crypto";
import { describe, expect, it } from "vitest";
import { RateLimitedError, UnauthorizedError } from "@/shared/errors/app-error";
import { SlidingWindowRateLimiter } from "@/shared/security/rate-limiter";
import { McpTokenVerifierService } from "@/slices/mcp-tokens/mcp-token-verifier.service";
import type { McpTokenRepository } from "@/slices/mcp-tokens/mcp-tokens.repository";
import { ProjectAccessService } from "@/slices/projects/project-access.service";
import type { ProjectRepository } from "@/slices/projects/projects.repository";
import { FakeAuditRepository, InMemoryAuthRepository } from "./test-fakes";

describe("Rate limiter eviction safety and anonymous MCP audit throttling", () => {
  it("never evicts blocked keys under 2000-key flood", () => {
    const limiter = new SlidingWindowRateLimiter(3, 60_000);
    for (let i = 0; i < 3; i += 1) limiter.recordFailure("target");
    for (let i = 0; i < 2100; i += 1) limiter.recordFailure(`noise-${i}`);
    expect(() => limiter.assertAllowed("target")).toThrow(RateLimitedError);
  });

  it("rate-limits and deduplicates audit events for repeated invalid MCP tokens", async () => {
    const audit = new FakeAuditRepository();
    const mcpLimiter = new SlidingWindowRateLimiter(2, 60_000);
    const tokenRepo = { findByHash: async () => null } as unknown as McpTokenRepository;
    const verifier = new McpTokenVerifierService(
      tokenRepo,
      new InMemoryAuthRepository(),
      new ProjectAccessService({} as ProjectRepository),
      new Sha256TokenGenerator(),
      audit,
      mcpLimiter
    );

    await expect(
      verifier.verifyBearerToken("Bearer eg_live_fake", "development", "read", "1.2.3.4")
    ).rejects.toThrow(UnauthorizedError);
    await expect(
      verifier.verifyBearerToken("Bearer eg_live_fake", "development", "read", "1.2.3.4")
    ).rejects.toThrow(UnauthorizedError);
    await expect(
      verifier.verifyBearerToken("Bearer eg_live_fake", "development", "read", "1.2.3.4")
    ).rejects.toThrow(RateLimitedError);
    expect(audit.events).toHaveLength(1);
  });
});
