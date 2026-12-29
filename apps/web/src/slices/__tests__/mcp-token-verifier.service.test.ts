import { Sha256TokenGenerator } from "@env-guard/crypto";
import { describe, expect, it } from "vitest";
import { ForbiddenError, UnauthorizedError } from "@/shared/errors/app-error";
import { McpTokenVerifierService } from "@/slices/mcp-tokens/mcp-token-verifier.service";
import type { McpTokenRepository } from "@/slices/mcp-tokens/mcp-tokens.repository";
import { ProjectAccessService } from "@/slices/projects/project-access.service";
import type { ProjectRepository } from "@/slices/projects/projects.repository";
import { InMemoryAuthRepository } from "./test-fakes";

describe("McpTokenVerifierService live RBAC revalidation", () => {
  it("blocks MCP push with 403 when token owner was demoted from DEVELOPER to VIEWER", async () => {
    const generator = new Sha256TokenGenerator();
    const issued = generator.generateToken("eg_live_");
    const authRepo = new InMemoryAuthRepository();
    const owner = await authRepo.createUser({
      name: "Demoted Dev",
      email: "dev@x.io",
      passwordHash: "hash:x",
      globalRole: "VIEWER"
    });
    const projectRepo = {
      findBySlug: async () => ({
        id: "p1",
        name: "Core",
        slug: "core",
        description: "",
        ownerId: "u1"
      }),
      findMembership: async () => ({
        role: "VIEWER" as const,
        allowedEnvironments: ["development" as const]
      })
    } as unknown as ProjectRepository;
    const tokenRepo = {
      findActiveByHash: async (hash: string) =>
        hash === issued.tokenHash
          ? {
              id: "tok-1",
              userId: owner.id,
              projectId: "p1",
              projectSlug: "core",
              projectName: "Core",
              allowedEnvironments: ["development" as const, "production" as const],
              scopes: ["read" as const, "write" as const]
            }
          : null,
      touchLastUsed: async () => {}
    } as unknown as McpTokenRepository;

    const verifier = new McpTokenVerifierService(
      tokenRepo,
      authRepo,
      new ProjectAccessService(projectRepo),
      generator
    );
    const header = `Bearer ${issued.plainToken}`;

    await expect(verifier.verifyBearerToken(header, "development", "write")).rejects.toThrow(
      ForbiddenError
    );
    await expect(verifier.verifyBearerToken(header, "production", "read")).rejects.toThrow(
      ForbiddenError
    );
    await expect(verifier.verifyBearerToken(header, "development", "read")).resolves.toMatchObject({
      allowedEnvironments: ["development"],
      scopes: ["read"]
    });
    await expect(
      verifier.verifyBearerToken("Bearer eg_live_revoked", "development", "read")
    ).rejects.toThrow(UnauthorizedError);
  });
});
