"use client";

import { useParams, useSearchParams } from "next/navigation";
import { useEffect, useMemo } from "react";
import { ProjectVaultLoadError } from "@/components/projects/project-vault-load-error";
import { ProjectVaultWorkspace } from "@/components/projects/project-vault-workspace";
import { UnlockCountdownPill } from "@/components/projects/unlock-countdown-pill";
import { VaultUnlockGate } from "@/components/projects/vault-unlock-gate";
import { VaultHeaderSlot } from "@/components/providers/vault-header-slot-provider";
import { ProjectVaultSkeleton } from "@/components/vault/vault-content-skeleton";
import { useProjectFileActions } from "@/hooks/use-project-file-actions";
import { useProjectVault } from "@/hooks/use-project-vault";

export function ProjectVaultContent() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const vault = useProjectVault(params.slug, searchParams.get("env"), searchParams.get("fileId"));
  const envFiles = useMemo(
    () => vault.files.filter((file) => file.environment === vault.activeEnv),
    [vault.files, vault.activeEnv]
  );
  const actions = useProjectFileActions({
    slug: params.slug,
    activeEnv: vault.activeEnv,
    activeFileId: vault.activeFileId,
    variables: vault.variables,
    setActiveFileId: vault.setActiveFileId,
    loadMetadata: vault.loadMetadata,
    loadFileContents: vault.loadFileContents,
    onVaultLocked: vault.lockVault
  });

  useEffect(() => {
    if (vault.project && !envFiles.some((file) => file.id === vault.activeFileId)) {
      vault.setActiveFileId(envFiles[0]?.id ?? null);
    }
  }, [vault.project, envFiles, vault.activeFileId, vault.setActiveFileId]);

  const headerPill = useMemo(
    () =>
      vault.unlocked ? (
        <UnlockCountdownPill
          expiresAt={vault.expiresAt}
          onLockNow={vault.lockVault}
          onExpired={vault.lockVault}
        />
      ) : null,
    [vault.unlocked, vault.expiresAt, vault.lockVault]
  );

  if (vault.loadError && !vault.project) return <ProjectVaultLoadError message={vault.loadError} />;
  if (!vault.project) return <ProjectVaultSkeleton />;

  return (
    <>
      <VaultHeaderSlot>{headerPill}</VaultHeaderSlot>
      {!vault.unlocked ? (
        <VaultUnlockGate
          projectName={vault.project.name}
          projectSlug={vault.project.slug}
          onUnlock={vault.unlockVault}
        />
      ) : (
        <ProjectVaultWorkspace
          project={vault.project}
          activeEnv={vault.activeEnv}
          envFiles={envFiles}
          activeFileId={vault.activeFileId}
          variables={vault.variables}
          versions={vault.versions}
          canWrite={vault.project.role !== "VIEWER"}
          saving={actions.saving}
          notice={actions.notice}
          errorMessage={actions.errorMessage}
          onSelectEnv={(env) => {
            actions.clearMessages();
            vault.setActiveEnv(env);
          }}
          onSelectFile={(fileId) => {
            actions.clearMessages();
            vault.setActiveFileId(fileId);
          }}
          onChangeVariables={vault.setVariables}
          onCreateFile={actions.createFolderFile}
          onSaveTable={actions.saveCurrentFile}
          onImportRaw={actions.importRawToFile}
          onExportFile={actions.downloadExport}
          onRollback={actions.rollbackFile}
        />
      )}
    </>
  );
}
