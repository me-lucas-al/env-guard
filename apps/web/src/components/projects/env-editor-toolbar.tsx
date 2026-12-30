"use client";

import { Download, FileCode2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";

interface EnvEditorToolbarProps {
  mode: "table" | "raw";
  canWrite: boolean;
  saving: boolean;
  onSelectMode: (mode: "table" | "raw") => void;
  onExportFile: (format: "env" | "example") => void;
  onSaveTable: () => void;
}

export function EnvEditorToolbar({
  mode,
  canWrite,
  saving,
  onSelectMode,
  onExportFile,
  onSaveTable
}: EnvEditorToolbarProps) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-1 rounded-md border bg-[var(--bg-subtle)] p-1">
        <Button
          size="sm"
          variant={mode === "table" ? "primary" : "ghost"}
          onClick={() => onSelectMode("table")}
        >
          Tabela
        </Button>
        {canWrite && (
          <Button
            size="sm"
            variant={mode === "raw" ? "primary" : "ghost"}
            onClick={() => onSelectMode("raw")}
          >
            <FileCode2 className="h-3.5 w-3.5" />
            .env bruto / Importar
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" variant="outline" onClick={() => onExportFile("example")}>
          <Download className="h-3.5 w-3.5" />
          .env.example
        </Button>
        <Button size="sm" variant="outline" onClick={() => onExportFile("env")}>
          <Download className="h-3.5 w-3.5" />
          Exportar .env
        </Button>
        {canWrite && mode === "table" && (
          <Button size="sm" onClick={onSaveTable} disabled={saving}>
            <Save className="h-3.5 w-3.5" />
            {saving ? "Criptografando..." : "Salvar alterações"}
          </Button>
        )}
      </div>
    </div>
  );
}
