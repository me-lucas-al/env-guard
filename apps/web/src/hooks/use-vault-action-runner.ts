"use client";

import { useCallback, useState } from "react";
import { ClientApiError, isProjectLockedError } from "@/shared/http/api-client";

export function useVaultActionRunner(onVaultLocked: () => void) {
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const clearMessages = useCallback(() => {
    setNotice(null);
    setErrorMessage(null);
  }, []);

  const runAction = async (work: () => Promise<unknown>): Promise<boolean> => {
    setErrorMessage(null);
    setSaving(true);
    try {
      await work();
      return true;
    } catch (error) {
      if (isProjectLockedError(error)) {
        onVaultLocked();
        return false;
      }
      setErrorMessage(error instanceof ClientApiError ? error.message : "Falha na operação");
      return false;
    } finally {
      setSaving(false);
    }
  };

  return { saving, notice, setNotice, errorMessage, clearMessages, runAction };
}
