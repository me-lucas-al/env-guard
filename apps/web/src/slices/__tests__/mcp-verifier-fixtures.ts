import { Sha256TokenGenerator } from "@env-guard/crypto";
import { McpTokenVerifierService } from "@/slices/mcp-tokens/mcp-token-verifier.service";
import type {
  McpTokenRepository,
  StoredMcpTokenRecord
} from "@/slices/mcp-tokens/mcp-tokens.repository";
import { ProjectAccessService } from "@/slices/projects/project-access.service";
import type { ProjectRepository } from "@/slices/projects/projects.repository";
import { FakeAuditRepository, InMemoryAuthRepository } from "./test-fakes";

function makeRecord(
  id: string,
  userId: string,
  tokenPrefix: string,
  overrides: Partial<StoredMcpTokenRecord> = {}
): StoredMcpTokenRecord {
  return {
    id,
    userId,
    projectId: "p1",
    projectSlug: "core",
    projectName: "Core",
    tokenPrefix,
    allowedEnvironments: ["development"],
    scopes: ["read"],
    expiresAt: new Date(Date.now() + 86_400_000),
    revokedAt: null,
    ...overrides
  };
}

export async function buildMcpVerifierFixture() {
  const generator = new Sha256TokenGenerator();
  const active = generator.generateToken("eg_live_");
  const revoked = generator.generateToken("eg_live_");
  const orphan = generator.generateToken("eg_live_");
  const expired = generator.generateToken("eg_live_");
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

  const records = new Map<string, StoredMcpTokenRecord>([
    [
      active.tokenHash,
      makeRecord("tok-1", owner.id, active.tokenPrefix, {
        allowedEnvironments: ["development", "production"],
        scopes: ["read", "write"]
      })
    ],
    [
      revoked.tokenHash,
      makeRecord("tok-2", owner.id, revoked.tokenPrefix, { revokedAt: new Date() })
    ],
    [orphan.tokenHash, makeRecord("tok-3", "deleted-user-id", orphan.tokenPrefix)],
    [
      expired.tokenHash,
      makeRecord("tok-4", owner.id, expired.tokenPrefix, {
        expiresAt: new Date(Date.now() - 10_000)
      })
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

  return { verifier, auditRepo, active, revoked, orphan, expired };
}
