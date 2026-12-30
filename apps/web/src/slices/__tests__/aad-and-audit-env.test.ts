import { HkdfAesGcmCipher } from "@env-guard/crypto";
import { describe, expect, it } from "vitest";
import type { AuditRepository } from "@/slices/audit/audit.repository";
import { AuditService } from "@/slices/audit/audit.service";
import { EnvCryptoMapper } from "@/slices/env-files/env-crypto-mapper";
import type { ProjectsService } from "@/slices/projects/projects.service";

const KEY = "0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef";

describe("Audit environment scoping and strict collision-free AAD prefixes", () => {
  it("hides production audit events from development-only VIEWER", async () => {
    const auditRepo: AuditRepository = {
      recordEvent: async () => {},
      listEvents: async () => [
        {
          id: "1",
          actorName: "A",
          actorEmail: "a@x",
          projectId: "p1",
          projectSlug: "core",
          source: "WEB",
          action: "ENV_FILE_UPDATED",
          metadata: { environment: "production" },
          createdAt: ""
        },
        {
          id: "2",
          actorName: "A",
          actorEmail: "a@x",
          projectId: "p1",
          projectSlug: "core",
          source: "WEB",
          action: "ENV_FILE_UPDATED",
          metadata: { environment: "development" },
          createdAt: ""
        }
      ]
    };
    const projectsService = {
      listProjects: async () => [{ id: "p1", allowedEnvironments: ["development"] }]
    } as unknown as ProjectsService;
    const service = new AuditService(auditRepo, projectsService);
    const visible = await service.listAuditEvents(
      { id: "u2", name: "V", email: "v@x", globalRole: "VIEWER" },
      {}
    );
    expect(visible.map((event) => event.id)).toEqual(["2"]);
  });

  it("strictly isolates variable 'v1' AAD from snapshot 'v1' and rejects legacy unprefixed AAD", () => {
    const cipher = new HkdfAesGcmCipher(KEY);
    const mapper = new EnvCryptoMapper(cipher);
    const [varEnc] = mapper.encryptVariables("p1", "f1", [
      { key: "v1", value: "var-val", description: "" }
    ]);
    const snapEnc = mapper.encryptSnapshot("p1", "f1", 1, [{ key: "v1", value: "var-val" }]);
    expect(() =>
      mapper.decryptSnapshot("p1", "f1", {
        id: "s1",
        versionNumber: 1,
        encryptedSnapshot: varEnc!.encryptedValue,
        iv: varEnc!.iv,
        authTag: varEnc!.authTag,
        createdByName: null,
        createdAt: ""
      })
    ).toThrow();
    expect(
      mapper.decryptSnapshot("p1", "f1", {
        id: "s2",
        versionNumber: 1,
        encryptedSnapshot: snapEnc.ciphertext,
        iv: snapEnc.iv,
        authTag: snapEnc.authTag,
        createdByName: null,
        createdAt: ""
      })
    ).toHaveLength(1);

    const legacy = cipher.encryptSecret("old-secret", "p1", "f1:LEGACY");
    expect(() =>
      mapper.decryptVariables("p1", "f1", [
        {
          id: "v-old",
          key: "LEGACY",
          encryptedValue: legacy.ciphertext,
          iv: legacy.iv,
          authTag: legacy.authTag,
          description: ""
        }
      ])
    ).toThrow();
  });
});
