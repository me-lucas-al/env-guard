"use client";

import { Plus } from "lucide-react";
import { EnvVariableRow } from "@/components/projects/env-variable-row";
import { Button } from "@/components/ui/button";
import { useStableRowKeys } from "@/hooks/use-stable-row-keys";
import type { EnvVariableDto } from "@/types/api";

interface EnvVariablesTableProps {
  variables: EnvVariableDto[];
  canWrite: boolean;
  onChangeVariables: (next: EnvVariableDto[]) => void;
}

export function EnvVariablesTable({
  variables,
  canWrite,
  onChangeVariables
}: EnvVariablesTableProps) {
  const { rowKeys, updateAt, removeAt, appendItem } = useStableRowKeys(
    variables,
    onChangeVariables
  );

  return (
    <form
      onSubmit={(event) => event.preventDefault()}
      autoComplete="off"
      className="overflow-x-auto"
    >
      <table className="w-full text-left text-xs">
        <thead>
          <tr className="border-b text-[var(--text-muted)]">
            <th className="p-2 font-medium">CHAVE</th>
            <th className="p-2 font-medium">VALOR (AES-256-GCM)</th>
            <th className="p-2 font-medium">DESCRIÇÃO</th>
            <th className="p-2 text-right font-medium">AÇÕES</th>
          </tr>
        </thead>
        <tbody>
          {variables.map((variable, index) => (
            <EnvVariableRow
              key={rowKeys[index]}
              variable={variable}
              canWrite={canWrite}
              onUpdate={(next) => updateAt(index, next)}
              onRemove={() => removeAt(index)}
            />
          ))}
        </tbody>
      </table>
      {canWrite && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="mt-3"
          onClick={() => appendItem({ key: "", value: "", description: "" })}
        >
          <Plus className="h-3.5 w-3.5" />
          Adicionar variável
        </Button>
      )}
    </form>
  );
}
