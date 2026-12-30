"use client";

import { EnvEditorPanel } from "@/components/projects/env-editor-panel";
import { ProjectEnvHeader } from "@/components/projects/project-env-header";
import { VersionHistoryPanel } from "@/components/projects/version-history-panel";
import { Card } from "@/components/ui/card";
import type { ProjectMeta } from "@/hooks/use-project-vault";
import { formatEnvironmentLabel } from "@/shared/lib/env-display";
import type {
  EnvFileMetaDto,
  EnvVariableDto,
  EnvironmentType,
  VersionHistoryDto
} from "@/types/api";

interface ProjectVaultWorkspaceProps {
  project: ProjectMeta;
  activeEnv: EnvironmentType;
  envFiles: EnvFileMetaDto[];
  activeFileId: string | null;
  variables: EnvVariableDto[];
  versions: VersionHistoryDto[];
  canWrite: boolean;
  saving: boolean;
  notice: string | null;
  errorMessage: string | null;
  onSelectEnv: (env: EnvironmentType) => void;
  onSelectFile: (fileId: string) => void;
  onChangeVariables: (next: EnvVariableDto[]) => void;
  onCreateFile: (folderPath: string, fileName: string) => Promise<boolean>;
  onSaveTable: () => void;
  onImportRaw: (rawContent: string) => Promise<boolean>;
  onExportFile: (format: "env" | "example") => void;
  onRollback: (versionNumber: number) => void;
}

export function ProjectVaultWorkspace(props: ProjectVaultWorkspaceProps) {
  return (
    <div className="space-y-5">
      <ProjectEnvHeader
        project={props.project}
        activeEnv={props.activeEnv}
        envFiles={props.envFiles}
        activeFileId={props.activeFileId}
        canWrite={props.canWrite}
        onSelectEnv={props.onSelectEnv}
        onSelectFile={props.onSelectFile}
        onCreateFile={props.onCreateFile}
      />
      {props.errorMessage && (
        <p className="rounded-md border border-[var(--status-prod)]/35 bg-[var(--status-prod)]/10 px-3 py-2 text-xs font-medium text-[var(--notice-error-text)]">
          {props.errorMessage}
        </p>
      )}
      {props.notice && (
        <p className="rounded-md border border-[var(--status-verified)]/35 bg-[var(--status-verified)]/12 px-3 py-2 text-xs font-medium text-[var(--notice-success-text)]">
          {props.notice}
        </p>
      )}
      {props.activeFileId ? (
        <>
          <EnvEditorPanel
            key={props.activeFileId}
            variables={props.variables}
            canWrite={props.canWrite}
            saving={props.saving}
            onChangeVariables={props.onChangeVariables}
            onSaveTable={props.onSaveTable}
            onImportRaw={props.onImportRaw}
            onExportFile={props.onExportFile}
          />
          <VersionHistoryPanel
            versions={props.versions}
            canWrite={props.canWrite}
            onRollback={props.onRollback}
          />
        </>
      ) : (
        <Card className="p-8 text-center text-sm text-[var(--text-secondary)]">
          Adicione uma pasta de <code className="font-mono">.env</code> acima para armazenar
          variáveis criptografadas em{" "}
          <span className="font-medium">{formatEnvironmentLabel(props.activeEnv)}</span>.
        </Card>
      )}
    </div>
  );
}
