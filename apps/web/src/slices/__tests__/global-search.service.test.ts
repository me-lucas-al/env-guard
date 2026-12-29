import { describe, expect, it } from "vitest";
import type { ProjectRepository } from "@/slices/projects/projects.repository";
import type { SearchRepository, SearchScope } from "@/slices/search/search.repository";
import { GlobalSearchService } from "@/slices/search/search.service";

describe("GlobalSearchService", () => {
  it("scopes search to allowed projects/environments and never returns secret values", async () => {
    let capturedScopes: SearchScope[] = [];
    const searchRepo: SearchRepository = {
      searchKeys: async (_query, scopes) => {
        capturedScopes = scopes;
        return [
          {
            key: "STRIPE_WEBHOOK_SECRET",
            projectSlug: "billing",
            projectName: "Billing",
            environment: "development",
            folderPath: "apps/api",
            fileName: ".env",
            fileId: "file-1"
          }
        ];
      }
    };
    const projectRepo = {
      listProjectsForUser: async () => [
        {
          id: "proj-billing",
          name: "Billing",
          slug: "billing",
          description: "",
          ownerId: "u1",
          role: "DEVELOPER" as const,
          allowedEnvironments: ["development" as const],
          envFileCount: 1,
          createdAt: new Date().toISOString()
        }
      ]
    } as unknown as ProjectRepository;

    const service = new GlobalSearchService(searchRepo, projectRepo);
    const hits = await service.searchAllowedKeys(
      { id: "dev-1", name: "Dev", email: "d@x.io", globalRole: "DEVELOPER" },
      "STRIPE"
    );

    expect(capturedScopes).toEqual([
      { projectId: "proj-billing", allowedEnvironments: ["development"] }
    ]);
    expect(hits).toHaveLength(1);
    expect("value" in hits[0]!).toBe(false);
    expect("encryptedValue" in hits[0]!).toBe(false);
  });
});
