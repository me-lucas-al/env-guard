import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { SessionUserProvider } from "@/components/providers/session-user-provider";
import { VaultHeaderSlotProvider } from "@/components/providers/vault-header-slot-provider";
import { VaultShell } from "@/components/vault/vault-shell";
import { getAppContainer } from "@/shared/container";
import { SESSION_COOKIE_NAME } from "@/shared/security/cookies";
import type { SessionUserDto } from "@/types/api";

async function resolveAuthenticatedUser(): Promise<SessionUserDto | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value ?? null;
  if (!token) {
    return null;
  }
  try {
    return await getAppContainer().authService.resolveSessionUser(token);
  } catch {
    return null;
  }
}

export default async function VaultLayout({ children }: { children: ReactNode }) {
  const user = await resolveAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  return (
    <SessionUserProvider user={user}>
      <VaultHeaderSlotProvider>
        <VaultShell user={user}>{children}</VaultShell>
      </VaultHeaderSlotProvider>
    </SessionUserProvider>
  );
}
