"use client";

import { KeyRound, LogOut, ShieldCheck, Terminal, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { SessionUserDto } from "@/types/api";

interface VaultSidebarProps {
  user: SessionUserDto;
  onSignOut: () => void;
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Projetos", icon: ShieldCheck, extraPrefix: "/projects/" },
  { href: "/tokens", label: "Tokens MCP", icon: Terminal },
  { href: "/audit", label: "Trilha de auditoria", icon: KeyRound },
  { href: "/team", label: "Equipe e perfis", icon: Users }
];

export function VaultSidebar({ user, onSignOut }: VaultSidebarProps) {
  const pathname = usePathname();

  return (
    <aside className="hidden w-60 shrink-0 flex-col border-r bg-[var(--bg-surface)] md:flex">
      <div className="flex h-14 items-center gap-2.5 border-b px-5">
        <div className="flex h-7 w-7 items-center justify-center rounded-md bg-[var(--accent-muted)] text-[var(--accent-primary)]">
          <KeyRound className="h-4 w-4" />
        </div>
        <span className="text-sm font-bold tracking-tight">ENV GUARD</span>
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {NAV_ITEMS.map((item) => {
          const active =
            pathname === item.href ||
            pathname.startsWith(`${item.href}/`) ||
            Boolean(item.extraPrefix && pathname.startsWith(item.extraPrefix));
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-2.5 rounded-md px-3 py-2 text-sm transition-colors ${
                active
                  ? "bg-[var(--accent-muted)] font-medium text-[var(--accent-primary)]"
                  : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>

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
    </aside>
  );
}
