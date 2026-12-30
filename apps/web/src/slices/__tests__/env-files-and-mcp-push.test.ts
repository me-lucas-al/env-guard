import { HkdfAesGcmCipher } from "@env-guard/crypto";
import { describe, expect, it } from "vitest";
import { ForbiddenError, ValidationError } from "@/shared/errors/app-error";
import { EnvCryptoMapper } from "@/slices/env-files/env-crypto-mapper";
import type {
  EnvFileRepository,
  EnvVersionRepository
} from "@/slices/env-files/env-files.repository";
import { folderPathSchema } from "@/slices/env-files/env-files.schema";
import type { EnvVariablesRepository } from "@/slices/env-files/env-variables.repository";
import { McpPushService } from "@/slices/env-files/mcp-push.service";
import { SnapshotWriter } from "@/slices/env-files/snapshot-writer";
import { FakeAuditRepository } from "./test-fakes";

const KEY = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

function buildPushService(savedVersions: number[]) {
  const fileRepo = {
    findFileByPath: async () => null,
    findEnvironmentId: async () => "env-dev",
    createFile: async () => "file-1",
    findFileById: async () => ({
      id: "file-1",
      projectId: "proj-1",
      environmentId: "env-dev",
      environment: "development" as const,
      folderPath: "apps/api",
      fileName: ".env",
      currentVersion: 1,
      variableCount: 0,
      updatedAt: new Date().toISOString()
    })
  } as unknown as EnvFileRepository;
  const varsRepo: EnvVariablesRepository = {
    listEncryptedVariables: async () => [],
    replaceVariablesWithSnapshot: async (_fid, _vars, snap) => {
      savedVersions.push(snap.versionNumber);
    }
  };
  const versionRepo = { createVersionSnapshot: async () => {} } as unknown as EnvVersionRepository;
  const writer = new SnapshotWriter(
    varsRepo,
    versionRepo,
    new EnvCryptoMapper(new HkdfAesGcmCipher(KEY))
  );
  return new McpPushService(fileRepo, writer, new FakeAuditRepository());
}

describe("folderPathSchema and McpPushService integrity", () => {
  it("rejects path traversal and non-normalized dot segments", () => {
    expect(folderPathSchema.safeParse("apps/web").success).toBe(true);
    expect(folderPathSchema.safeParse(".").success).toBe(true);
    expect(folderPathSchema.safeParse("../etc").success).toBe(false);
    expect(folderPathSchema.safeParse("apps/./web").success).toBe(false);
    expect(folderPathSchema.safeParse("/abs/path").success).toBe(false);
  });

  it("creates new file at v1, rejects duplicate keys with 400, and enforces write scope", async () => {
    const savedVersions: number[] = [];
    const service = buildPushService(savedVersions);
    const token = {
      id: "t1",
      userId: "u1",
      projectId: "proj-1",
      projectSlug: "core",
      projectName: "Core",
      tokenPrefix: "eg_live_test01",
      allowedEnvironments: ["development" as const],
      scopes: ["read" as const, "write" as const],
      expiresAt: new Date(Date.now() + 86_400_000)
    };
    const baseInput = {
      projectSlug: "core",
      environment: "development" as const,
      folderPath: "apps/api",
      fileName: ".env"
    };

    const result = await service.pushEnvFile(token, {
      ...baseInput,
      variables: [{ key: "PORT", value: "3000", description: "" }]
    });
    expect(result.version).toBe(1);
    expect(savedVersions).toEqual([1]);

    await expect(
      service.pushEnvFile(token, {
        ...baseInput,
        variables: [
          { key: "PORT", value: "3000", description: "" },
          { key: "PORT", value: "4000", description: "" }
        ]
      })
    ).rejects.toThrow(ValidationError);

    await expect(
      service.pushEnvFile({ ...token, scopes: ["read"] }, { ...baseInput, variables: [] })
    ).rejects.toThrow(ForbiddenError);
  });
});
