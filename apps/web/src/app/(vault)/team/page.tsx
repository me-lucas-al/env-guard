"use client";

import { useCallback, useEffect, useState } from "react";
import { useVaultUser } from "@/components/providers/session-user-provider";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { apiRequest, ClientApiError } from "@/shared/http/api-client";
import type { RoleType, TeamUserDto } from "@/types/api";

const ROLES: RoleType[] = ["ADMIN", "DEVELOPER", "VIEWER"];

export default function TeamPage() {
  const user = useVaultUser();
  const [users, setUsers] = useState<TeamUserDto[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadTeam = useCallback(async () => {
    try {
      const res = await apiRequest<{ users: TeamUserDto[] }>("/api/team/users");
      setUsers(res.users);
    } catch (error) {
      setErrorMessage(
        error instanceof ClientApiError ? error.message : "Não foi possível carregar os perfis"
      );
    }
  }, []);

  useEffect(() => {
    loadTeam().catch(() => {});
  }, [loadTeam]);

  const updateUserRole = async (userId: string, globalRole: RoleType) => {
    setErrorMessage(null);
    try {
      await apiRequest("/api/team/users", {
        method: "PATCH",
        body: JSON.stringify({ userId, globalRole })
      });
      await loadTeam();
    } catch (error) {
      setErrorMessage(
        error instanceof ClientApiError ? error.message : "Falha ao atualizar o perfil"
      );
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Equipe e perfis</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Gerencie os perfis RBAC (ADMIN, DEVELOPER, VIEWER) nos cofres do Env Guard.
        </p>
      </div>
      {errorMessage && (
        <p className="rounded-md border border-[var(--status-prod)]/35 bg-[var(--status-prod)]/10 px-3 py-2 text-xs font-medium text-[var(--notice-error-text)]">
          {errorMessage}
        </p>
      )}
      <Card className="overflow-hidden">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b bg-[var(--bg-subtle)] text-[var(--text-muted)]">
              <th className="p-3">USUÁRIO</th>
              <th className="p-3">E-MAIL</th>
              <th className="p-3">PERFIL</th>
              <th className="p-3 text-right">ATUALIZAR PERFIL</th>
            </tr>
          </thead>
          <tbody>
            {users.map((member) => (
              <tr key={member.id} className="border-b last:border-0">
                <td className="p-3 font-medium">{member.name}</td>
                <td className="p-3 font-mono text-[var(--text-secondary)]">{member.email}</td>
                <td className="p-3">
                  <Badge variant="amber">{member.globalRole}</Badge>
                </td>
                <td className="p-3 text-right">
                  <select
                    aria-label={`Perfil de ${member.name}`}
                    value={member.globalRole}
                    disabled={user.globalRole !== "ADMIN"}
                    onChange={(e) => updateUserRole(member.id, e.target.value as RoleType)}
                    className="h-8 rounded-md border bg-[var(--bg-subtle)] px-2 text-xs disabled:opacity-50"
                  >
                    {ROLES.map((role) => (
                      <option key={role} value={role}>
                        {role}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
