import { apiRequest } from "@/shared/http/api-client";
import type {
  EnvFileMetaDto,
  EnvVariableDto,
  EnvironmentType,
  RoleType,
  VersionHistoryDto
} from "@/types/api";

export interface ProjectMeta {
  id: string;
  name: string;
  slug: string;
  description: string;
  role: RoleType;
  allowedEnvironments: EnvironmentType[];
}

export async function fetchProjectMetadataBundle(slug: string) {
  const [detail, status, fileList] = await Promise.all([
    apiRequest<{ project: ProjectMeta; role: RoleType; allowedEnvironments: EnvironmentType[] }>(
      `/api/projects/${slug}`
    ),
    apiRequest<{ unlocked: boolean; expiresAt: string | null }>(`/api/projects/${slug}/unlock`),
    apiRequest<{ files: EnvFileMetaDto[] }>(`/api/projects/${slug}/env-files`)
  ]);
  return {
    project: {
      ...detail.project,
      role: detail.role,
      allowedEnvironments: detail.allowedEnvironments
    },
    unlocked: status.unlocked,
    expiresAt: status.expiresAt,
    files: fileList.files
  };
}

export async function fetchFileVariablesAndHistory(slug: string, fileId: string) {
  const [data, history] = await Promise.all([
    apiRequest<{ variables: EnvVariableDto[]; expiresAt: string }>(
      `/api/projects/${slug}/env-files/${fileId}`
    ),
    apiRequest<{ versions: VersionHistoryDto[] }>(
      `/api/projects/${slug}/env-files/${fileId}/versions`
    )
  ]);
  return { variables: data.variables, expiresAt: data.expiresAt, versions: history.versions };
}

export function requestProjectUnlock(slug: string, password: string) {
  return apiRequest<{ unlocked: boolean; expiresAt: string }>(`/api/projects/${slug}/unlock`, {
    method: "POST",
    body: JSON.stringify({ password })
  });
}

export function requestProjectLock(slug: string) {
  return apiRequest(`/api/projects/${slug}/lock`, { method: "POST" });
}
