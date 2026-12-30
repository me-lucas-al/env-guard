"use client";

import { AlertTriangle } from "lucide-react";
import { AddEnvFileForm } from "@/components/projects/add-env-file-form";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { ProjectMeta } from "@/hooks/use-project-vault";
import { formatEnvFileDisplayPath, formatEnvironmentLabel } from "@/shared/lib/env-display";
import type { EnvFileMetaDto, EnvironmentType } from "@/types/api";

interface ProjectEnvHeaderProps {
  project: ProjectMeta;
  activeEnv: EnvironmentType;
  envFiles: EnvFileMetaDto[];
  activeFileId: string | null;
  canWrite: boolean;
  onSelectEnv: (env: EnvironmentType) => void;
  onSelectFile: (fileId: string) => void;
  onCreateFile: (folderPath: string, fileName: string) => Promise<boolean>;
}

const ACTIVE_ENV_TAB_CLASSES: Record<EnvironmentType, string> = {
  development:
    "border-[var(--status-dev)] bg-[var(--status-dev)]/15 text-[var(--status-dev)] font-semibold",
  staging:
    "border-[var(--status-staging)] bg-[var(--status-staging)]/15 text-[var(--status-staging)] font-semibold",
  production:
    "border-[var(--status-prod)] bg-[var(--status-prod)]/15 text-[var(--status-prod)] font-semibold"
};

export function ProjectEnvHeader(props: ProjectEnvHeaderProps) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">{props.project.name}</h1>
          <p className="font-mono text-xs text-[var(--text-muted)]">{props.project.slug}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Ambientes">
          {props.project.allowedEnvironments.map((env) => {
            const isActive = props.activeEnv === env;
            return (
              <button
                key={env}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => props.onSelectEnv(env)}
                className={`inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-xs transition-colors cursor-pointer ${
                  isActive
                    ? ACTIVE_ENV_TAB_CLASSES[env]
                    : "bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                }`}
              >
                {env === "production" && <AlertTriangle className="h-3.5 w-3.5" />}
                {formatEnvironmentLabel(env)}
              </button>
            );
          })}
        </div>
      </div>

      {props.activeEnv === "production" && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-md border border-[var(--status-prod)]/40 bg-[var(--status-prod)]/10 px-3 py-2 text-xs font-medium text-[var(--status-prod)]"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" />
          Ambiente de Produção ativo — alterações impactam segredos de produção e ficam registradas
          na trilha de auditoria.
        </div>
      )}

      <Card className="flex flex-wrap items-center justify-between gap-3 p-3">
        <div className="flex flex-wrap items-center gap-2">
          {props.envFiles.map((file) => (
            <button
              key={file.id}
              type="button"
              onClick={() => props.onSelectFile(file.id)}
              className={`rounded-md border px-3 py-1.5 font-mono text-xs transition-colors cursor-pointer ${
                props.activeFileId === file.id
                  ? "border-[var(--accent-primary)] bg-[var(--accent-muted)] text-[var(--accent-primary)]"
                  : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
              }`}
            >
              {formatEnvFileDisplayPath(file.folderPath, file.fileName)}{" "}
              <Badge variant="neutral" className="ml-1">
                v{file.currentVersion}
              </Badge>
            </button>
          ))}
        </div>
        {props.canWrite && (
          <AddEnvFileForm environment={props.activeEnv} onCreateFile={props.onCreateFile} />
        )}
      </Card>
    </>
  );
}
