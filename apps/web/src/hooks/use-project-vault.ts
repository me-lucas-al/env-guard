"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useProjectFileLoader } from "@/hooks/use-project-file-loader";
import { useVaultUnlockState } from "@/hooks/use-vault-unlock-state";
import { ClientApiError } from "@/shared/http/api-client";
import { fetchProjectMetadataBundle, type ProjectMeta } from "@/shared/http/project-vault-api";
import type { EnvFileMetaDto, EnvironmentType } from "@/types/api";

export type { ProjectMeta };

export function useProjectVault(
  slug: string,
  initialEnv?: string | null,
  initialFileId?: string | null
) {
  const [project, setProject] = useState<ProjectMeta | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeEnv, setActiveEnv] = useState<EnvironmentType>("development");
  const [files, setFiles] = useState<EnvFileMetaDto[]>([]);
  const [activeFileId, setActiveFileId] = useState<string | null>(initialFileId ?? null);
  const initKeyRef = useRef<string | null>(null);
  const clearRef = useRef<() => void>(() => {});

  const unlock = useVaultUnlockState(
    slug,
    useCallback(() => clearRef.current(), [])
  );
  const handleForceLock = useCallback(() => {
    unlock.syncUnlockStatus(false, null);
    clearRef.current();
  }, [unlock.syncUnlockStatus]);

  const loader = useProjectFileLoader(slug, unlock.setExpiresAt, handleForceLock);
  clearRef.current = loader.clearLoadedSecrets;

  const loadMetadata = useCallback(async () => {
    try {
      setLoadError(null);
      const bundle = await fetchProjectMetadataBundle(slug);
      setProject(bundle.project);
      unlock.syncUnlockStatus(bundle.unlocked, bundle.expiresAt);
      setFiles(bundle.files);
      const initKey = `${slug}:${initialEnv ?? ""}:${initialFileId ?? ""}`;
      if (initKeyRef.current !== initKey) {
        initKeyRef.current = initKey;
        const allowed = bundle.project.allowedEnvironments;
        const nextEnv = allowed.includes(initialEnv as EnvironmentType)
          ? (initialEnv as EnvironmentType)
          : allowed[0];
        if (nextEnv) setActiveEnv(nextEnv);
        if (initialFileId) setActiveFileId(initialFileId);
      }
    } catch (error) {
      setLoadError(
        error instanceof ClientApiError ? error.message : "Não foi possível carregar o projeto."
      );
    }
  }, [slug, initialEnv, initialFileId, unlock.syncUnlockStatus]);

  useEffect(() => {
    loadMetadata();
  }, [loadMetadata]);

  useEffect(() => {
    loader.clearLoadedSecrets();
    if (unlock.unlocked && activeFileId) {
      loader.loadFileContents(activeFileId).catch(() => {});
    }
  }, [unlock.unlocked, activeFileId, loader.loadFileContents, loader.clearLoadedSecrets]);

  return {
    project,
    loadError,
    unlocked: unlock.unlocked,
    expiresAt: unlock.expiresAt,
    activeEnv,
    setActiveEnv,
    files,
    activeFileId,
    setActiveFileId,
    variables: loader.variables,
    setVariables: loader.setVariables,
    versions: loader.versions,
    loadMetadata,
    loadFileContents: loader.loadFileContents,
    unlockVault: unlock.unlockVault,
    lockVault: unlock.lockVault
  };
}
