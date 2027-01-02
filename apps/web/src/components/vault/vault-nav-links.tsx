"use client";

import { KeyRound, ShieldCheck, Terminal, Users } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { RoleType } from "@/types/api";

interface VaultNavLinksProps {
  globalRole: RoleType;
  onNavigate?: () => void;
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Projetos", icon: ShieldCheck, extraPrefix: "/projects/" },
  { href: "/tokens", label: "Tokens MCP", icon: Terminal },
  { href: "/audit", label: "Trilha de auditoria", icon: KeyRound },
  { href: "/team", label: "Equipe e perfis", icon: Users, adminOnly: true }
];

export function VaultNavLinks({ globalRole, onNavigate }: VaultNavLinksProps) {
  const pathname = usePathname();
  const visibleItems = NAV_ITEMS.filter((item) => !item.adminOnly || globalRole === "ADMIN");

  return (
    <nav className="flex-1 space-y-1 p-3" aria-label="Navegação principal">
      {visibleItems.map((item) => {
        const active =
          pathname === item.href ||
          pathname.startsWith(`${item.href}/`) ||
          Boolean(item.extraPrefix && pathname.startsWith(item.extraPrefix));
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            onClick={onNavigate}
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
  );
}
