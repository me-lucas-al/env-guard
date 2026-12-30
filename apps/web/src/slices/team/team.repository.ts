import type { EnvironmentType, GlobalRole, ProjectRole } from "@env-guard/db";

export interface TeamUserSummary {
  id: string;
  name: string;
  email: string;
  globalRole: GlobalRole;
  createdAt: string;
}

export interface ProjectMemberSummary {
  id: string;
  userId: string;
  name: string;
  email: string;
  role: ProjectRole;
  allowedEnvironments: EnvironmentType[];
}

export interface TeamRepository {
  listAllUsers(): Promise<TeamUserSummary[]>;
  countAdmins(): Promise<number>;
  updateUserGlobalRole(userId: string, globalRole: GlobalRole): Promise<TeamUserSummary | null>;
  listProjectMembers(projectId: string): Promise<ProjectMemberSummary[]>;
  upsertProjectMember(input: {
    projectId: string;
    userId: string;
    role: ProjectRole;
    allowedEnvironments: EnvironmentType[];
  }): Promise<void>;
  removeProjectMember(projectId: string, userId: string): Promise<void>;
}
