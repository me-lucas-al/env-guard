"use client";

import { AddEnvFileForm } from "@/components/projects/add-env-file-form";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { ProjectMeta } from "@/hooks/use-project-vault";
import type { EnvFileMetaDto, EnvironmentType } from "@/types/api";

interface ProjectEnvHeaderProps {
  project: ProjectMeta;
  activeEnv: EnvironmentType;
  envFiles: EnvFileMetaDto[];
  activeFileId: string | null;
  canWrite: boolean;
  onSelectEnv: (env: EnvironmentType) => void;
  onSelectFile: (fileId: string) => void;
  onCreateFile: (folderPath: string, fileName: string) => Promise<void>;
}

export function ProjectEnvHeader(props: ProjectEnvHeaderProps) {
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight">{props.project.name}</h1>
          <p className="font-mono text-xs text-[var(--text-muted)]">{props.project.slug}</p>
        </div>
        <div className="flex items-center gap-2">
          {props.project.allowedEnvironments.map((env) => (
            <Button
              key={env}
              size="sm"
              variant={props.activeEnv === env ? "primary" : "outline"}
              onClick={() => props.onSelectEnv(env)}
            >
              {env}
            </Button>
          ))}
        </div>
      </div>

      <Card className="flex flex-wrap items-center justify-between gap-3 p-3">
        <div className="flex flex-wrap items-center gap-2">
          {props.envFiles.map((file) => (
            <button
              key={file.id}
              type="button"
              onClick={() => props.onSelectFile(file.id)}
              className={`rounded-md border px-3 py-1.5 font-mono text-xs transition-colors ${
                props.activeFileId === file.id
                  ? "border-[var(--accent-primary)] bg-[var(--accent-muted)] text-[var(--accent-primary)]"
                  : "bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
              }`}
            >
              {file.folderPath}/{file.fileName}{" "}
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
