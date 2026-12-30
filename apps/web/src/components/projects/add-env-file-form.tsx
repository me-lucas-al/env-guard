"use client";

import { FolderPlus } from "lucide-react";
import type { FormEvent } from "react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatEnvironmentLabel } from "@/shared/lib/env-display";
import type { EnvironmentType } from "@/types/api";

interface AddEnvFileFormProps {
  environment: EnvironmentType;
  onCreateFile: (folderPath: string, fileName: string) => Promise<boolean>;
}

export function AddEnvFileForm({ environment, onCreateFile }: AddEnvFileFormProps) {
  const [folderPath, setFolderPath] = useState("");
  const [fileName, setFileName] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submitNewFile = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      const normalizedFolder = folderPath.trim() || ".";
      const normalizedFile = fileName.trim() || ".env";
      const created = await onCreateFile(normalizedFolder, normalizedFile);
      if (created) {
        setFolderPath("");
        setFileName("");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submitNewFile} className="flex flex-wrap items-end gap-2">
      <label className="flex flex-col gap-1">
        <span className="text-[11px] font-medium text-[var(--text-secondary)]">Pasta</span>
        <Input
          value={folderPath}
          onChange={(e) => setFolderPath(e.target.value)}
          placeholder="Pasta (ex.: apps/web)"
          className="h-8 w-44 font-mono text-xs"
        />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-[11px] font-medium text-[var(--text-secondary)]">Arquivo</span>
        <Input
          value={fileName}
          onChange={(e) => setFileName(e.target.value)}
          placeholder="Arquivo (ex.: .env.local)"
          className="h-8 w-44 font-mono text-xs"
          required
        />
      </label>
      <Button type="submit" size="sm" variant="secondary" disabled={submitting}>
        <FolderPlus className="h-3.5 w-3.5" />
        Adicionar em {formatEnvironmentLabel(environment)}
      </Button>
    </form>
  );
}
