"use client";

import { Menu, Moon, Search, Sun } from "lucide-react";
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const signOutUser = async () => {
    await apiRequest("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  };

  return (
    <div className="flex min-h-screen bg-[var(--bg-canvas)]">
      <VaultSidebar
        user={user}
        onSignOut={signOutUser}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-between gap-3 border-b bg-[var(--bg-surface)] px-4 md:px-5">
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Abrir menu"
            >
              <Menu className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSearchOpen(true)}
              aria-label="Buscar chave"
              className="gap-2 sm:gap-3"
            >
              <Search className="h-3.5 w-3.5 text-[var(--text-muted)]" />
              <span className="hidden text-[var(--text-secondary)] sm:inline">Buscar chave...</span>
              <kbd className="hidden rounded border bg-[var(--bg-subtle)] px-1.5 py-0.5 font-mono text-[10px] sm:inline">
                Ctrl K
              </kbd>
            </Button>
          </div>
          <div className="flex items-center gap-2">
            {headerRight}
            <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label="Alternar tema">
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
          </div>
        </header>
        <main className="mx-auto w-full max-w-6xl flex-1 p-4 md:p-6">{children}</main>
      </div>
      <GlobalSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </div>
  );
}
