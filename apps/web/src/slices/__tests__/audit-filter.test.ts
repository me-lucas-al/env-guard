import { describe, expect, it } from "vitest";
import type { AuditFilter, AuditRepository } from "@/slices/audit/audit.repository";
import { AuditService } from "@/slices/audit/audit.service";
import type { ProjectsService } from "@/slices/projects/projects.service";

describe("AuditService filter forwarding and RBAC scoping", () => {
  it("forwards source, projectSlug, actor, and action filters and scopes non-admins", async () => {
    const receivedFilters: AuditFilter[] = [];
    const auditRepo: AuditRepository = {
      recordEvent: async () => {},
      listEvents: async (filter) => {
        receivedFilters.push(filter);
        return [];
      }
    };
    const projectsService = {
      listProjects: async () => [{ id: "proj-dev-1", allowedEnvironments: ["development"] }]
    } as unknown as ProjectsService;
    const service = new AuditService(auditRepo, projectsService);

    await service.listAuditEvents(
      { id: "u1", name: "Admin", email: "a@x.io", globalRole: "ADMIN" },
      { source: "MCP", projectSlug: "demo-monorepo", actor: "admin@", action: "MCP_ACCESS_DENIED" }
    );
    await service.listAuditEvents(
      { id: "u2", name: "Dev", email: "d@x.io", globalRole: "DEVELOPER" },
      { source: "INVALID", projectSlug: " demo-monorepo ", actor: " dev ", action: "MCP_DIFF" }
    );

    expect(receivedFilters[0]).toEqual({
      projectIds: undefined,
      projectSlug: "demo-monorepo",
      actorQuery: "admin@",
      source: "MCP",
      action: "MCP_ACCESS_DENIED",
      limit: 150
    });
    expect(receivedFilters[1]).toEqual({
      projectIds: ["proj-dev-1"],
      projectSlug: "demo-monorepo",
      actorQuery: "dev",
      source: undefined,
      action: "MCP_DIFF",
      limit: 150
    });
  });
});
