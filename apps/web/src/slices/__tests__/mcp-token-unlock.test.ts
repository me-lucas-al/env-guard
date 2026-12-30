import { describe, expect, it } from "vitest";
import { ProjectLockedError, UnauthorizedError } from "@/shared/errors/app-error";
import { mapMcpTokenRow } from "@/slices/mcp-tokens/mcp-tokens.mapper";
import { buildTokenUnlockHarness } from "./mcp-token-unlock-fixtures";

describe("MCP token unlock gate, mapper whitelist, and project deletion guard", () => {
  it("rejects token creation and project delete with 423 when locked, allows with password", async () => {
    const { actor, tokenService, projectsService } = await buildTokenUnlockHarness();
    const baseInput = {
      projectSlug: "core",
      name: "Agent",
      allowedEnvironments: ["development" as const],
      scopes: ["read" as const],
      expiresInDays: 30
    };

    await expect(tokenService.createScopedToken(actor, baseInput, null)).rejects.toThrow(
      ProjectLockedError
    );
    await expect(
      tokenService.createScopedToken(actor, { ...baseInput, password: "wrong" }, null)
    ).rejects.toThrow(UnauthorizedError);

    const created = await tokenService.createScopedToken(
      actor,
      { ...baseInput, password: "Vault#1" },
      null
    );
    expect(created.plainToken.startsWith("eg_live_")).toBe(true);
    await expect(projectsService.deleteProject(actor, "core", null)).rejects.toThrow(
      ProjectLockedError
    );

    const mapped = mapMcpTokenRow({
      id: "t1",
      name: "Agent",
      projectId: "p1",
      projectSlug: "core",
      projectName: "Core",
      tokenPrefix: "eg_live_123456",
      allowedEnvironments: ["development"],
      scopes: ["read"],
      expiresAt: new Date(),
      lastUsedAt: null,
      revokedAt: null,
      createdAt: new Date(),
      ...({ tokenHash: "SECRET_HASH_MUST_NOT_LEAK" } as object)
    });
    expect("tokenHash" in mapped).toBe(false);
  });
});
