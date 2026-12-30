import { describe, expect, it } from "vitest";
import { ForbiddenError, UnauthorizedError } from "@/shared/errors/app-error";
import { buildMcpVerifierFixture } from "./mcp-verifier-fixtures";

describe("McpTokenVerifierService live RBAC revalidation and audit logging", () => {
  it("blocks unauthorized MCP attempts and records MCP_ACCESS_DENIED events", async () => {
    const { verifier, auditRepo, active, revoked, orphan, expired } =
      await buildMcpVerifierFixture();

    await expect(
      verifier.verifyBearerToken(`Bearer ${active.plainToken}`, "development", "write")
    ).rejects.toThrow(ForbiddenError);
    await expect(
      verifier.verifyBearerToken(`Bearer ${active.plainToken}`, "production", "read")
    ).rejects.toThrow(ForbiddenError);
    await expect(
      verifier.verifyBearerToken(`Bearer ${revoked.plainToken}`, "development", "read")
    ).rejects.toThrow(UnauthorizedError);
    await expect(
      verifier.verifyBearerToken(`Bearer ${orphan.plainToken}`, "development", "read")
    ).rejects.toThrow(UnauthorizedError);
    await expect(
      verifier.verifyBearerToken(`Bearer ${expired.plainToken}`, "development", "read")
    ).rejects.toThrow(UnauthorizedError);
    await expect(
      verifier.verifyBearerToken(`Bearer ${active.plainToken}`, "development", "read")
    ).resolves.toMatchObject({ allowedEnvironments: ["development"], scopes: ["read"] });

    expect(auditRepo.events).toHaveLength(5);
    expect(
      auditRepo.events.every((e) => e.source === "MCP" && e.action === "MCP_ACCESS_DENIED")
    ).toBe(true);
    expect(auditRepo.events[0]?.metadata).toMatchObject({
      tokenPrefix: active.tokenPrefix,
      environment: "development"
    });
    expect(auditRepo.events[1]?.metadata).toMatchObject({ environment: "production" });
    expect(auditRepo.events[2]?.metadata).toMatchObject({
      tokenPrefix: revoked.tokenPrefix,
      reason: "Token MCP revogado"
    });
    expect(auditRepo.events[3]?.actorUserId).toBeNull();
    expect(auditRepo.events[4]?.metadata).toMatchObject({
      tokenPrefix: expired.tokenPrefix,
      reason: "Token MCP expirado"
    });
  });
});
