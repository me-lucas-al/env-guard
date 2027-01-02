"use client";

import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";

interface RawEnvImporterProps {
  rawText: string;
  canWrite: boolean;
  saving: boolean;
  onChangeText: (value: string) => void;
  onApplyImport: () => void;
}

export function RawEnvImporter({
  rawText,
  canWrite,
  saving,
  onChangeText,
  onApplyImport
}: RawEnvImporterProps) {
  return (
    <div className="space-y-3">
      <textarea
        aria-label="Conteúdo .env para importar"
        value={rawText}
        onChange={(e) => onChangeText(e.target.value)}
        disabled={!canWrite}
        rows={12}
        placeholder={"DATABASE_URL=postgresql://...\nJWT_SECRET=..."}
        className="w-full rounded-md border bg-[var(--bg-subtle)] p-3 font-mono text-xs text-[var(--text-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]"
      />
      {canWrite && (
        <Button size="sm" onClick={onApplyImport} disabled={saving}>
          <Upload className="h-3.5 w-3.5" />
          {saving ? "Importando..." : "Importar e criptografar .env"}
        </Button>
      )}
    </div>
  );
}
