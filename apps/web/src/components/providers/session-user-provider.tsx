"use client";

import type { ReactNode } from "react";
import { createContext, useContext } from "react";
import type { SessionUserDto } from "@/types/api";

const SessionUserContext = createContext<SessionUserDto | null>(null);

export function SessionUserProvider({
  user,
  children
}: {
  user: SessionUserDto;
  children: ReactNode;
}) {
  return <SessionUserContext.Provider value={user}>{children}</SessionUserContext.Provider>;
}

export function useVaultUser(): SessionUserDto {
  const user = useContext(SessionUserContext);
  if (!user) {
    throw new Error("useVaultUser must be used within SessionUserProvider");
  }
  return user;
}
