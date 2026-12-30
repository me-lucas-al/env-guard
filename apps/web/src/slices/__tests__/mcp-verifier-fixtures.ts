import { Sha256TokenGenerator } from "@env-guard/crypto";
import { McpTokenVerifierService } from "@/slices/mcp-tokens/mcp-token-verifier.service";
import type {
  McpTokenRepository,
  StoredMcpTokenRecord
} from "@/slices/mcp-tokens/mcp-tokens.repository";
import { ProjectAccessService } from "@/slices/projects/project-access.service";
import type { ProjectRepository } from "@/slices/projects/projects.repository";
import { FakeAuditRepository, InMemoryAuthRepository } from "./test-fakes";

export async function buildMcpVerifierFixture() {
  const generator = new Sha256TokenGenerator();
  const active = generator.generateToken("eg_live_");
  const revoked = generator.generateToken("eg_live_");
  const orphan = generator.generateToken("eg_live_");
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

  const base = { projectId: "p1", projectSlug: "core", projectName: "Core" };
  const records = new Map<string, StoredMcpTokenRecord>([
    [
      active.tokenHash,
      {
        ...base,
        id: "tok-1",
        userId: owner.id,
        tokenPrefix: active.tokenPrefix,
        allowedEnvironments: ["development", "production"],
        scopes: ["read", "write"],
        revokedAt: null
      }
    ],
    [
      revoked.tokenHash,
      {
        ...base,
        id: "tok-2",
        userId: owner.id,
        tokenPrefix: revoked.tokenPrefix,
        allowedEnvironments: ["development"],
        scopes: ["read"],
        revokedAt: new Date()
      }
    ],
    [
      orphan.tokenHash,
      {
        ...base,
        id: "tok-3",
        userId: "deleted-user-id",
        tokenPrefix: orphan.tokenPrefix,
        allowedEnvironments: ["development"],
        scopes: ["read"],
        revokedAt: null
      }
    ]
  ]);
  const tokenRepo = {
    findByHash: async (hash: string) => records.get(hash) ?? null,
    touchLastUsed: async () => {}
  } as unknown as McpTokenRepository;
  const auditRepo = new FakeAuditRepository();
  const verifier = new McpTokenVerifierService(
    tokenRepo,
    authRepo,
    new ProjectAccessService(projectRepo),
    generator,
    auditRepo
  );

  return { verifier, auditRepo, active, revoked, orphan };
}
