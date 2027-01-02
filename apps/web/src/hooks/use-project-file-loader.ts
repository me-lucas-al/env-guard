"use client";

import { useCallback, useRef, useState } from "react";
import { isProjectLockedError } from "@/shared/http/api-client";
import { fetchFileVariablesAndHistory } from "@/shared/http/project-vault-api";
import type { EnvVariableDto, VersionHistoryDto } from "@/types/api";

export function useProjectFileLoader(
  slug: string,
  onExpiresAt: (expiresAt: string | null) => void,
  onLocked: () => void
) {
  const [variables, setVariables] = useState<EnvVariableDto[]>([]);
  const [versions, setVersions] = useState<VersionHistoryDto[]>([]);
  const seqRef = useRef(0);

  const clearLoadedSecrets = useCallback(() => {
    seqRef.current += 1;
    setVariables([]);
    setVersions([]);
  }, []);

  const loadFileContents = useCallback(
    async (fileId: string) => {
      const seq = ++seqRef.current;
      try {
        const res = await fetchFileVariablesAndHistory(slug, fileId);
        if (seq !== seqRef.current) return;
        setVariables(res.variables);
        onExpiresAt(res.expiresAt);
        setVersions(res.versions);
      } catch (error) {
        if (seq === seqRef.current && isProjectLockedError(error)) {
          onLocked();
        }
      }
    },
    [slug, onExpiresAt, onLocked]
  );

  return { variables, setVariables, versions, clearLoadedSecrets, loadFileContents };
}
