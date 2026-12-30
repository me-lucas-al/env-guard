import { Card } from "@/components/ui/card";

export function VaultContentSkeleton() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Carregando conteúdo">
      <div className="space-y-2">
        <div className="h-7 w-52 rounded-md bg-[var(--bg-subtle)]" />
        <div className="h-4 w-96 max-w-full rounded-md bg-[var(--bg-subtle)]" />
      </div>
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Card className="h-36 bg-[var(--bg-surface)] p-5" />
        <Card className="h-36 bg-[var(--bg-surface)] p-5" />
        <Card className="h-36 bg-[var(--bg-surface)] p-5" />
      </div>
    </div>
  );
}

export function ProjectVaultSkeleton() {
  return (
    <div className="space-y-5 animate-pulse" aria-busy="true" aria-label="Carregando cofre">
      <div className="flex items-center justify-between gap-3">
        <div className="space-y-2">
          <div className="h-6 w-48 rounded-md bg-[var(--bg-subtle)]" />
          <div className="h-3.5 w-32 rounded-md bg-[var(--bg-subtle)]" />
        </div>
        <div className="flex gap-2">
          <div className="h-8 w-24 rounded-md bg-[var(--bg-subtle)]" />
          <div className="h-8 w-24 rounded-md bg-[var(--bg-subtle)]" />
        </div>
      </div>
      <Card className="h-14 bg-[var(--bg-surface)]" />
      <Card className="h-64 bg-[var(--bg-surface)]" />
    </div>
  );
}
