import { Sha256TokenGenerator } from "@env-guard/crypto";
import { SlidingWindowRateLimiter } from "@/shared/security/rate-limiter";
import type { McpTokenRepository } from "@/slices/mcp-tokens/mcp-tokens.repository";
import { McpTokenService } from "@/slices/mcp-tokens/mcp-tokens.service";
import { ProjectAccessService } from "@/slices/projects/project-access.service";
import { ProjectSecretAuthorizer } from "@/slices/projects/project-secret-authorizer.service";
import { ProjectUnlockGuardService } from "@/slices/projects/project-unlock-guard.service";
import type { ProjectRepository } from "@/slices/projects/projects.repository";
import { ProjectsService } from "@/slices/projects/projects.service";
import { FakeAuditRepository, FakePasswordHasher, InMemoryAuthRepository } from "./test-fakes";
import { InMemoryUnlockSessionRepository } from "./unlock-test-fakes";

export async function buildTokenUnlockHarness() {
  const authRepo = new InMemoryAuthRepository();
  const actor = await authRepo.createUser({
    name: "Admin",
    email: "a@x.io",
    passwordHash: "hash:Vault#1",
    globalRole: "ADMIN"
  });
  const projectRepo = {
    findBySlug: async () => ({
      id: "p1",
      name: "Core",
      slug: "core",
      description: "",
      ownerId: actor.id
    }),
    findMembership: async () => ({
      role: "ADMIN" as const,
      allowedEnvironments: ["development" as const]
    }),
    deleteProject: async () => {}
  } as unknown as ProjectRepository;
  const tokenGen = new Sha256TokenGenerator();
  const access = new ProjectAccessService(projectRepo);
  const guard = new ProjectUnlockGuardService(
    new InMemoryUnlockSessionRepository(),
    access,
    tokenGen
  );
  const authorizer = new ProjectSecretAuthorizer(
    guard,
    authRepo,
    new FakePasswordHasher(),
    new SlidingWindowRateLimiter(5, 60_000)
  );
  const audit = new FakeAuditRepository();
  const tokenRepo = {
    createToken: async (input: { name: string; tokenPrefix: string; expiresAt: Date }) => ({
      id: "tok-1",
      name: input.name,
      projectId: "p1",
      projectSlug: "core",
      projectName: "Core",
      tokenPrefix: input.tokenPrefix,
      allowedEnvironments: ["development" as const],
      scopes: ["read" as const],
      expiresAt: input.expiresAt.toISOString(),
      lastUsedAt: null,
      revokedAt: null,
      createdAt: new Date().toISOString()
    })
  } as unknown as McpTokenRepository;

  const tokenService = new McpTokenService(tokenRepo, access, authorizer, tokenGen, audit);
  const projectsService = new ProjectsService(projectRepo, access, audit, authorizer);
  return { actor, tokenService, projectsService };
}
