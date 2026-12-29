"use client";

import { useParams, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo } from "react";
import { ProjectVaultWorkspace } from "@/components/projects/project-vault-workspace";
import { UnlockCountdownPill } from "@/components/projects/unlock-countdown-pill";
import { VaultUnlockGate } from "@/components/projects/vault-unlock-gate";
import { VaultShell } from "@/components/vault/vault-shell";
import { useProjectFileActions } from "@/hooks/use-project-file-actions";
import { useProjectVault } from "@/hooks/use-project-vault";
import { useSessionUser } from "@/hooks/use-session-user";

function ProjectVaultContent() {
  const params = useParams<{ slug: string }>();
  const searchParams = useSearchParams();
  const { user, loading } = useSessionUser();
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
    if (!vault.project) return;
    if (!envFiles.some((file) => file.id === vault.activeFileId)) {
      vault.setActiveFileId(envFiles[0]?.id ?? null);
    }
  }, [vault.project, envFiles, vault.activeFileId, vault.setActiveFileId]);

  if (loading || !user || !vault.project) {
    return null;
  }

  return (
    <VaultShell
      user={user}
      headerRight={
        vault.unlocked ? (
          <UnlockCountdownPill
            expiresAt={vault.expiresAt}
            onLockNow={vault.lockVault}
            onExpired={vault.lockVault}
          />
        ) : undefined
      }
    >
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
          onSelectEnv={vault.setActiveEnv}
          onSelectFile={vault.setActiveFileId}
          onChangeVariables={vault.setVariables}
          onCreateFile={actions.createFolderFile}
          onSaveTable={actions.saveCurrentFile}
          onImportRaw={actions.importRawToFile}
          onExportFile={actions.downloadExport}
          onRollback={actions.rollbackFile}
        />
      )}
    </VaultShell>
  );
}

export default function ProjectVaultPage() {
  return (
    <Suspense fallback={null}>
      <ProjectVaultContent />
    </Suspense>
  );
}
