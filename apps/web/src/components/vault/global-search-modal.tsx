"use client";

import { Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useGlobalKeySearch } from "@/hooks/use-global-key-search";
import { formatEnvFileDisplayPath, formatEnvironmentLabel } from "@/shared/lib/env-display";
import type { GlobalSearchHitDto } from "@/types/api";

interface GlobalSearchModalProps {
  open: boolean;
  onClose: () => void;
}

export function GlobalSearchModal({ open, onClose }: GlobalSearchModalProps) {
  const router = useRouter();
  const { query, setQuery, hits, loading } = useGlobalKeySearch(open, onClose);

  if (!open) return null;

  const openSearchHit = (hit: GlobalSearchHitDto) => {
    onClose();
    router.push(`/projects/${hit.projectSlug}?env=${hit.environment}&fileId=${hit.fileId}`);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Busca global de chaves"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/70 px-4 pt-24 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-lg border bg-[var(--bg-surface)] shadow-2xl"
      >
        <div className="flex items-center gap-2 border-b px-4 py-3">
          <Search className="h-4 w-4 text-[var(--accent-primary)]" />
          <Input
            autoFocus
            aria-label="Buscar nome da chave"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar nome da chave nos projetos permitidos (valores permanecem bloqueados)..."
            className="border-0 bg-transparent focus-visible:ring-0"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar busca"
            className="text-[var(--text-muted)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="max-h-80 overflow-y-auto p-2">
          {loading && <p className="px-3 py-4 text-xs text-[var(--text-muted)]">Buscando...</p>}
          {!loading && query.trim().length >= 2 && hits.length === 0 && (
            <p className="px-3 py-4 text-xs text-[var(--text-muted)]">Nenhuma chave encontrada.</p>
          )}
          {hits.map((hit) => (
            <button
              key={`${hit.fileId}-${hit.key}`}
              type="button"
              onClick={() => openSearchHit(hit)}
              className="flex w-full items-center justify-between rounded-md px-3 py-2.5 text-left hover:bg-[var(--bg-subtle)]"
            >
              <div>
                <p className="font-mono text-sm font-medium text-[var(--accent-primary)]">
                  {hit.key}
                </p>
                <p className="font-mono text-xs text-[var(--text-secondary)]">
                  {hit.projectSlug} / {formatEnvFileDisplayPath(hit.folderPath, hit.fileName)}
                </p>
              </div>
              <Badge variant={hit.environment}>{formatEnvironmentLabel(hit.environment)}</Badge>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
