import { describe, expect, it } from "vitest";
import { ForbiddenError, ValidationError } from "@/shared/errors/app-error";
import { ProjectAccessService } from "@/slices/projects/project-access.service";
import type { ProjectRepository } from "@/slices/projects/projects.repository";
import type { TeamRepository } from "@/slices/team/team.repository";
import { TeamService } from "@/slices/team/team.service";
import { FakeAuditRepository } from "./test-fakes";

function createProjectAccess(
  role: "ADMIN" | "DEVELOPER" | "VIEWER",
  envs: ("development" | "staging" | "production")[]
) {
  const projectRepo = {
    findBySlug: async () => ({
      id: "p1",
      name: "Core",
      slug: "core",
      description: "",
      ownerId: "u1"
    }),
    findMembership: async () => ({ role, allowedEnvironments: envs })
  } as unknown as ProjectRepository;
  return new ProjectAccessService(projectRepo);
}

describe("RBAC rules", () => {
  it("blocks VIEWER writes, blocks DEVELOPER from production, and protects last ADMIN", async () => {
    const viewerService = createProjectAccess("VIEWER", ["development"]);
    const viewerAccess = await viewerService.requireProjectAccess(
      { id: "v1", name: "V", email: "v@x.io", globalRole: "VIEWER" },
      "core"
    );
    expect(() => viewerService.assertEnvironmentAccess(viewerAccess, "development", true)).toThrow(
      ForbiddenError
    );

    const devService = createProjectAccess("DEVELOPER", ["development", "staging"]);
    const devAccess = await devService.requireProjectAccess(
      { id: "d1", name: "D", email: "d@x.io", globalRole: "DEVELOPER" },
      "core"
    );
    expect(() => devService.assertEnvironmentAccess(devAccess, "production", false)).toThrow(
      ForbiddenError
    );

    const teamRepo = {
      countAdmins: async () => 1,
      updateUserGlobalRole: async () => null
    } as unknown as TeamRepository;
    const teamService = new TeamService(teamRepo, new FakeAuditRepository());
    await expect(
      teamService.changeGlobalRole(
        { id: "a1", name: "A", email: "a@x.io", globalRole: "ADMIN" },
        { userId: "a1", globalRole: "DEVELOPER" }
      )
    ).rejects.toThrow(ValidationError);
  });
});
