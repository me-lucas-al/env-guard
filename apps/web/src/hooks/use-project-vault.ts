"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useVaultUnlockState } from "@/hooks/use-vault-unlock-state";
import { isProjectLockedError } from "@/shared/http/api-client";
import {
  fetchFileVariablesAndHistory,
  fetchProjectMetadataBundle,
  type ProjectMeta
} from "@/shared/http/project-vault-api";
import type {
  EnvFileMetaDto,
  EnvVariableDto,
  EnvironmentType,
  VersionHistoryDto
} from "@/types/api";

export type { ProjectMeta };

export function useProjectVault(
  slug: string,
  initialEnv?: string | null,
  initialFileId?: string | null
) {
  const [project, setProject] = useState<ProjectMeta | null>(null);
  const [activeEnv, setActiveEnv] = useState<EnvironmentType>("development");
  const [files, setFiles] = useState<EnvFileMetaDto[]>([]);
  const [activeFileId, setActiveFileId] = useState<string | null>(initialFileId ?? null);
  const [variables, setVariables] = useState<EnvVariableDto[]>([]);
  const [versions, setVersions] = useState<VersionHistoryDto[]>([]);
  const envInitKeyRef = useRef<string | null>(null);

  const clearLoadedSecrets = useCallback(() => {
    setVariables([]);
    setVersions([]);
  }, []);

  const unlockState = useVaultUnlockState(slug, clearLoadedSecrets);

  const loadMetadata = useCallback(async () => {
    const bundle = await fetchProjectMetadataBundle(slug);
    setProject(bundle.project);
    unlockState.syncUnlockStatus(bundle.unlocked, bundle.expiresAt);
    setFiles(bundle.files);
    const allowed = bundle.project.allowedEnvironments;
    const initKey = `${slug}:${initialEnv ?? ""}`;
    if (envInitKeyRef.current !== initKey) {
      envInitKeyRef.current = initKey;
      const preferred = allowed.includes(initialEnv as EnvironmentType)
        ? (initialEnv as EnvironmentType)
        : allowed[0];
      if (preferred) setActiveEnv(preferred);
    }
  }, [slug, initialEnv, unlockState.syncUnlockStatus]);

  const loadFileContents = useCallback(
    async (fileId: string) => {
      try {
        const res = await fetchFileVariablesAndHistory(slug, fileId);
        setVariables(res.variables);
        unlockState.setExpiresAt(res.expiresAt);
        setVersions(res.versions);
      } catch (error) {
        if (isProjectLockedError(error)) {
          unlockState.syncUnlockStatus(false, null);
          clearLoadedSecrets();
        }
      }
    },
    [slug, clearLoadedSecrets, unlockState.setExpiresAt, unlockState.syncUnlockStatus]
  );

  useEffect(() => {
    loadMetadata().catch(() => {});
  }, [loadMetadata]);

  useEffect(() => {
    if (unlockState.unlocked && activeFileId) {
      loadFileContents(activeFileId).catch(() => {});
    }
  }, [unlockState.unlocked, activeFileId, loadFileContents]);

  return {
    project,
    unlocked: unlockState.unlocked,
    expiresAt: unlockState.expiresAt,
    activeEnv,
    setActiveEnv,
    files,
    activeFileId,
    setActiveFileId,
    variables,
    setVariables,
    versions,
    loadMetadata,
    loadFileContents,
    unlockVault: unlockState.unlockVault,
    lockVault: unlockState.lockVault
  };
}
