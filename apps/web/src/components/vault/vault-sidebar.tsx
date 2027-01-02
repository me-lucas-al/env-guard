"use client";

import { KeyRound, LogOut, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { VaultNavLinks } from "@/components/vault/vault-nav-links";
import type { SessionUserDto } from "@/types/api";

interface VaultSidebarProps {
  user: SessionUserDto;
  onSignOut: () => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

export function VaultSidebar({ user, onSignOut, mobileOpen, onCloseMobile }: VaultSidebarProps) {
  const content = (
    <div className="flex h-full w-60 flex-col bg-[var(--bg-surface)]">
      <div className="flex h-14 items-center justify-between border-b px-5">
        <div className="flex items-center gap-2.5">
          <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--accent-muted)] text-[var(--accent-primary)]">
            <KeyRound className="h-4 w-4" />
          </div>
          <span className="text-sm font-bold tracking-tight">ENV GUARD</span>
        </div>
        {onCloseMobile && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onCloseMobile}
            aria-label="Fechar menu"
            className="md:hidden"
          >
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      <VaultNavLinks globalRole={user.globalRole} onNavigate={onCloseMobile} />

      <div className="border-t p-3">
        <div className="mb-2 flex items-center justify-between gap-2 px-1">
          <div className="min-w-0">
            <p className="truncate text-xs font-medium">{user.name}</p>
            <p className="truncate text-[11px] text-[var(--text-muted)]">{user.email}</p>
          </div>
          <Badge variant="amber">{user.globalRole}</Badge>
        </div>
        <Button variant="ghost" size="sm" className="w-full justify-start" onClick={onSignOut}>
          <LogOut className="h-3.5 w-3.5" />
          Sair
        </Button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden shrink-0 border-r md:flex">{content}</aside>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 flex md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu"
        >
          <div className="fixed inset-0 bg-black/60" onClick={onCloseMobile} />
          <aside className="relative z-10 flex border-r">{content}</aside>
        </div>
      )}
    </>
  );
}
