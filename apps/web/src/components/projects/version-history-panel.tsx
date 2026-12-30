"use client";

import { History, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { VersionHistoryDto } from "@/types/api";

interface VersionHistoryPanelProps {
  versions: VersionHistoryDto[];
  canWrite: boolean;
  onRollback: (versionNumber: number) => void;
}

export function VersionHistoryPanel({ versions, canWrite, onRollback }: VersionHistoryPanelProps) {
  return (
    <Card className="p-4">
      <div className="mb-3 flex items-center gap-2">
        <History className="h-4 w-4 text-[var(--accent-primary)]" />
        <h3 className="text-sm font-semibold">Histórico de versões e diff de chaves</h3>
      </div>

      <div className="space-y-2">
        {versions.map((item, index) => (
          <div
            key={item.versionNumber}
            className="flex flex-wrap items-center justify-between gap-2 rounded-md border bg-[var(--bg-subtle)] px-3 py-2 text-xs"
          >
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Badge variant={index === 0 ? "verified" : "neutral"}>v{item.versionNumber}</Badge>
                <span className="text-[var(--text-secondary)]">
                  {item.createdByName ?? "Sistema"} ·{" "}
                  {new Date(item.createdAt).toLocaleString("pt-BR")}
                </span>
                <span className="font-mono text-[var(--text-muted)]">
                  {item.variableCount === 1 ? "1 chave" : `${item.variableCount} chaves`}
                </span>
              </div>
              <div className="flex flex-wrap gap-1 font-mono text-[11px]">
                {item.addedKeys.map((key) => (
                  <span key={`add-${key}`} className="text-[var(--notice-success-text)]">
                    +{key}
                  </span>
                ))}
                {item.changedKeys.map((key) => (
                  <span key={`chg-${key}`} className="text-[var(--badge-amber-text)]">
                    ~{key}
                  </span>
                ))}
                {item.removedKeys.map((key) => (
                  <span key={`rem-${key}`} className="text-[var(--notice-error-text)]">
                    -{key}
                  </span>
                ))}
              </div>
            </div>

            {canWrite && index > 0 && (
              <Button size="sm" variant="outline" onClick={() => onRollback(item.versionNumber)}>
                <RotateCcw className="h-3.5 w-3.5" />
                Restaurar
              </Button>
            )}
          </div>
        ))}
        {versions.length === 0 && (
          <p className="text-xs text-[var(--text-muted)]">Nenhuma versão registrada ainda.</p>
        )}
      </div>
    </Card>
  );
}
