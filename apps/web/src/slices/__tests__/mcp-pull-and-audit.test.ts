import { HkdfAesGcmCipher } from "@env-guard/crypto";
import { describe, expect, it } from "vitest";
import { EnvCryptoMapper } from "@/slices/env-files/env-crypto-mapper";
import type { EnvFileRepository } from "@/slices/env-files/env-files.repository";
import type { EnvVariablesRepository } from "@/slices/env-files/env-variables.repository";
import { McpPullService } from "@/slices/env-files/mcp-pull.service";
import { FakeAuditRepository } from "./test-fakes";

const KEY = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

describe("McpPullService audit actions and metadata", () => {
  it("records MCP_DIFF for diff mode and MCP_SYNC for sync mode with env and path", async () => {
    const fileRepo = {
      findFileByPath: async () => ({
        id: "f1",
        projectId: "p1",
        environmentId: "e1",
        environment: "development" as const,
        folderPath: "apps/web",
        fileName: ".env.local",
        currentVersion: 2,
        variableCount: 0,
        updatedAt: new Date().toISOString()
      })
    } as unknown as EnvFileRepository;
    const varsRepo: EnvVariablesRepository = {
      listEncryptedVariables: async () => [],
      replaceVariablesWithSnapshot: async () => {}
    };
    const auditRepo = new FakeAuditRepository();
    const pullService = new McpPullService(
      fileRepo,
      varsRepo,
      new EnvCryptoMapper(new HkdfAesGcmCipher(KEY)),
      auditRepo
    );
    const token = {
      id: "t1",
      userId: "u1",
      projectId: "p1",
      projectSlug: "demo",
      projectName: "Demo",
      tokenPrefix: "eg_live_123456",
      allowedEnvironments: ["development" as const],
      scopes: ["read" as const],
      expiresAt: new Date(Date.now() + 86_400_000)
    };

    await pullService.pullEnvFile(token, "demo", "development", "apps/web", ".env.local", "diff");
    await pullService.pullEnvFile(token, "demo", "development", "apps/web", ".env.local", "sync");

    expect(auditRepo.events.map((e) => e.action)).toEqual(["MCP_DIFF", "MCP_SYNC"]);
    expect(auditRepo.events[0]?.metadata).toMatchObject({
      environment: "development",
      folderPath: "apps/web",
      fileName: ".env.local"
    });
  });
});
