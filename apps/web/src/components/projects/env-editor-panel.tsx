"use client";

import { serializeEnvEntries } from "@env-guard/crypto/env-parser";
import { useState } from "react";
import { EnvEditorToolbar } from "@/components/projects/env-editor-toolbar";
import { EnvVariablesTable } from "@/components/projects/env-variables-table";
import { RawEnvImporter } from "@/components/projects/raw-env-importer";
import { Card } from "@/components/ui/card";
import type { EnvVariableDto } from "@/types/api";

interface EnvEditorPanelProps {
  variables: EnvVariableDto[];
  canWrite: boolean;
  saving: boolean;
  onChangeVariables: (next: EnvVariableDto[]) => void;
  onSaveTable: () => void;
  onImportRaw: (rawContent: string) => Promise<boolean>;
  onExportFile: (format: "env" | "example") => void;
}

export function EnvEditorPanel({
  variables,
  canWrite,
  saving,
  onChangeVariables,
  onSaveTable,
  onImportRaw,
  onExportFile
}: EnvEditorPanelProps) {
  const [mode, setMode] = useState<"table" | "raw">("table");
  const [rawText, setRawText] = useState("");

  const selectEditorMode = (nextMode: "table" | "raw") => {
    if (nextMode === "raw" && canWrite) {
      const validEntries = variables.filter((item) => item.key.trim().length > 0);
      setRawText(serializeEnvEntries(validEntries));
      setMode("raw");
      return;
    }
    setRawText("");
    setMode("table");
  };

  const applyRawImport = async () => {
    const succeeded = await onImportRaw(rawText);
    if (succeeded) {
      setRawText("");
      setMode("table");
    }
  };

  return (
    <Card className="p-4">
      <EnvEditorToolbar
        mode={mode}
        canWrite={canWrite}
        saving={saving}
        onSelectMode={selectEditorMode}
        onExportFile={onExportFile}
        onSaveTable={onSaveTable}
      />
      {mode === "table" || !canWrite ? (
        <EnvVariablesTable
          variables={variables}
          canWrite={canWrite}
          onChangeVariables={onChangeVariables}
        />
      ) : (
        <RawEnvImporter
          rawText={rawText}
          canWrite={canWrite}
          saving={saving}
          onChangeText={setRawText}
          onApplyImport={applyRawImport}
        />
      )}
    </Card>
  );
}
