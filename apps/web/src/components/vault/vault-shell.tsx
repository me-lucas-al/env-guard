"use client";

import { Moon, Search, Sun } from "lucide-react";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { useTheme } from "@/components/providers/theme-provider";
import { useVaultHeaderSlot } from "@/components/providers/vault-header-slot-provider";
import { Button } from "@/components/ui/button";
import { GlobalSearchModal } from "@/components/vault/global-search-modal";
import { VaultSidebar } from "@/components/vault/vault-sidebar";
import { apiRequest } from "@/shared/http/api-client";
import type { SessionUserDto } from "@/types/api";

interface VaultShellProps {
  user: SessionUserDto;
  children: ReactNode;
}

export function VaultShell({ user, children }: VaultShellProps) {
  const router = useRouter();
  const { theme, toggleTheme } = useTheme();
  const headerRight = useVaultHeaderSlot();
  const [searchOpen, setSearchOpen] = useState(false);

  useEffect(() => {
    const toggleOnShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", toggleOnShortcut);
    return () => window.removeEventListener("keydown", toggleOnShortcut);
  }, []);

  const signOutUser = async () => {
    await apiRequest("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  };

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)]">
      <VaultSidebar user={user} onSignOut={signOutUser} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between gap-3 border-b bg-[var(--bg-surface)] px-5">
          <Button variant="outline" size="sm" onClick={() => setSearchOpen(true)} className="gap-3">
            <Search className="h-3.5 w-3.5 text-[var(--text-muted)]" />
            <span className="text-[var(--text-secondary)]">Buscar chave...</span>
            <kbd className="rounded border bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10px]">
              Ctrl K
            </kbd>
          </Button>
          <div className="flex items-center gap-2">
            {headerRight}
            <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Alternar tema">
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 p-6">{children}</main>
      </div>
      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
