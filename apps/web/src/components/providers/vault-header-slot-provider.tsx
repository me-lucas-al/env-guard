"use client";

import type { ReactNode } from "react";
import { createContext, useContext, useEffect, useState } from "react";

const VaultHeaderSlotValueContext = createContext<ReactNode>(null);
const VaultHeaderSlotSetterContext = createContext<(node: ReactNode) => void>(() => {});

export function VaultHeaderSlotProvider({ children }: { children: ReactNode }) {
  const [headerRight, setHeaderRight] = useState<ReactNode>(null);

  return (
    <VaultHeaderSlotSetterContext.Provider value={setHeaderRight}>
      <VaultHeaderSlotValueContext.Provider value={headerRight}>
        {children}
      </VaultHeaderSlotValueContext.Provider>
    </VaultHeaderSlotSetterContext.Provider>
  );
}

export function useVaultHeaderSlot(): ReactNode {
  return useContext(VaultHeaderSlotValueContext);
}

export function VaultHeaderSlot({ children }: { children: ReactNode }) {
  const setHeaderRight = useContext(VaultHeaderSlotSetterContext);

  useEffect(() => {
    setHeaderRight(children);
  }, [children, setHeaderRight]);

  useEffect(() => {
    return () => setHeaderRight(null);
  }, [setHeaderRight]);

  return null;
}
