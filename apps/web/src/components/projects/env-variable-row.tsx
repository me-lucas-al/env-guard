"use client";

import { Check, Copy, Eye, EyeOff, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSecretRevealCopy } from "@/hooks/use-secret-reveal-copy";
import type { EnvVariableDto } from "@/types/api";

interface EnvVariableRowProps {
  variable: EnvVariableDto;
  canWrite: boolean;
  onUpdate: (next: EnvVariableDto) => void;
  onRemove: () => void;
}

export function EnvVariableRow({ variable, canWrite, onUpdate, onRemove }: EnvVariableRowProps) {
  const { revealed, copied, toggleReveal, copySecretValue } = useSecretRevealCopy(variable.value);

  return (
    <tr className="border-b last:border-0">
      <td className="p-2">
        <Input
          aria-label="Nome da variável"
          value={variable.key}
          disabled={!canWrite}
          autoComplete="off"
          className="font-mono text-xs text-[var(--accent-primary)]"
          placeholder="CHAVE_VARIAVEL"
          onChange={(e) => onUpdate({ ...variable, key: e.target.value })}
        />
      </td>
      <td className="p-2">
        <Input
          aria-label="Valor secreto"
          type={revealed ? "text" : "password"}
          value={variable.value}
          disabled={!canWrite}
          autoComplete="off"
          className="font-mono text-xs"
          placeholder="valor_secreto"
          onChange={(e) => onUpdate({ ...variable, value: e.target.value })}
        />
      </td>
      <td className="p-2">
        <Input
          aria-label="Descrição opcional"
          value={variable.description}
          disabled={!canWrite}
          autoComplete="off"
          className="text-xs"
          placeholder="Nota opcional"
          onChange={(e) => onUpdate({ ...variable, description: e.target.value })}
        />
      </td>
      <td className="p-2">
        <div className="flex items-center justify-end gap-1">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={toggleReveal}
            title={revealed ? "Ocultar valor" : "Revelar por 15s"}
            aria-label={revealed ? "Ocultar valor" : "Revelar por 15s"}
          >
            {revealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={copySecretValue}
            title="Copiar valor"
            aria-label="Copiar valor"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-[var(--notice-success-text)]" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </Button>
          {canWrite && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={onRemove}
              title="Remover"
              aria-label="Remover variável"
            >
              <Trash2 className="h-3.5 w-3.5 text-[var(--notice-error-text)]" />
            </Button>
          )}
        </div>
      </td>
    </tr>
  );
}
