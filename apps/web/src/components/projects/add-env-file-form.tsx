"use client";

import { FolderPlus } from "lucide-react";
import type { FormEvent } from "react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { EnvironmentType } from "@/types/api";

interface AddEnvFileFormProps {
  environment: EnvironmentType;
  onCreateFile: (folderPath: string, fileName: string) => Promise<void>;
}

export function AddEnvFileForm({ environment, onCreateFile }: AddEnvFileFormProps) {
  const [folderPath, setFolderPath] = useState(".");
  const [fileName, setFileName] = useState(".env");
  const [submitting, setSubmitting] = useState(false);

  const submitNewFile = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    try {
      await onCreateFile(folderPath, fileName);
      setFolderPath(".");
      setFileName(".env");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={submitNewFile} className="flex flex-wrap items-center gap-2">
      <Input
        value={folderPath}
        onChange={(e) => setFolderPath(e.target.value)}
        placeholder="Pasta (ex.: apps/web)"
        className="w-44 font-mono text-xs"
        required
      />
      <Input
        value={fileName}
        onChange={(e) => setFileName(e.target.value)}
        placeholder=".env.local"
        className="w-32 font-mono text-xs"
        required
      />
      <Button type="submit" size="sm" variant="secondary" disabled={submitting}>
        <FolderPlus className="h-3.5 w-3.5" />
        Adicionar em {environment}
      </Button>
    </form>
  );
}
