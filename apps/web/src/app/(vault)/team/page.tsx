"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { VaultShell } from "@/components/vault/vault-shell";
import { useSessionUser } from "@/hooks/use-session-user";
import { apiRequest, ClientApiError } from "@/shared/http/api-client";
import type { RoleType, TeamUserDto } from "@/types/api";

const ROLES: RoleType[] = ["ADMIN", "DEVELOPER", "VIEWER"];

export default function TeamPage() {
  const { user, loading } = useSessionUser();
  const [users, setUsers] = useState<TeamUserDto[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadTeam = useCallback(async () => {
    try {
      const res = await apiRequest<{ users: TeamUserDto[] }>("/api/team/users");
      setUsers(res.users);
    } catch (error) {
      setErrorMessage(error instanceof ClientApiError ? error.message : "Unable to load profiles");
    }
  }, []);

  useEffect(() => {
    if (user) loadTeam().catch(() => {});
  }, [user, loadTeam]);

  if (loading || !user) return null;

  const updateUserRole = async (userId: string, globalRole: RoleType) => {
    setErrorMessage(null);
    try {
      await apiRequest("/api/team/users", {
        method: "PATCH",
        body: JSON.stringify({ userId, globalRole })
      });
      await loadTeam();
    } catch (error) {
      setErrorMessage(error instanceof ClientApiError ? error.message : "Role update failed");
    }
  };

  return (
    <VaultShell user={user}>
      <div className="space-y-5">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Team & User Profiles</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Manage RBAC roles (`ADMIN`, `DEVELOPER`, `VIEWER`) across Env Guard vaults.
          </p>
        </div>
        {errorMessage && (
          <p className="rounded-md border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-400">
            {errorMessage}
          </p>
        )}
        <Card className="overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b bg-[var(--bg-subtle)] text-[var(--text-muted)]">
                <th className="p-3">USER</th>
                <th className="p-3">EMAIL</th>
                <th className="p-3">ROLE</th>
                <th className="p-3 text-right">UPDATE PROFILE</th>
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
    </VaultShell>
  );
}
