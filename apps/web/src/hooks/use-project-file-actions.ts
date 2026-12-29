"use client";

import { useState } from "react";
import { ClientApiError, isProjectLockedError } from "@/shared/http/api-client";
import { downloadTextFile } from "@/shared/http/download-text-file";
import {
  createProjectEnvFile,
  exportProjectEnvFile,
  importProjectRawEnv,
  rollbackProjectEnvVersion,
  saveProjectEnvVariables
} from "@/shared/http/project-env-mutations";
import type { EnvVariableDto, EnvironmentType } from "@/types/api";

interface FileActionsArgs {
  slug: string;
  activeEnv: EnvironmentType;
  activeFileId: string | null;
  variables: EnvVariableDto[];
  setActiveFileId: (id: string | null) => void;
  loadMetadata: () => Promise<void>;
  loadFileContents: (fileId: string) => Promise<void>;
  onVaultLocked: () => void;
}

export function useProjectFileActions(args: FileActionsArgs) {
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const runAction = async (work: () => Promise<void>): Promise<boolean> => {
    setErrorMessage(null);
    setSaving(true);
    try {
      await work();
      return true;
    } catch (error) {
      if (isProjectLockedError(error)) {
        args.onVaultLocked();
        return false;
      }
      setErrorMessage(error instanceof ClientApiError ? error.message : "Operation failed");
      return false;
    } finally {
      setSaving(false);
    }
  };

  const createFolderFile = async (folderPath: string, fileName: string) => {
    await runAction(async () => {
      const res = await createProjectEnvFile(args.slug, args.activeEnv, folderPath, fileName);
      await args.loadMetadata();
      args.setActiveFileId(res.file.id);
      setNotice(`Added ${folderPath}/${fileName}.`);
    });
  };

  const saveCurrentFile = () =>
    runAction(async () => {
      if (!args.activeFileId) return;
      const variables = args.variables.filter((item) => item.key.trim().length > 0);
      await saveProjectEnvVariables(args.slug, args.activeFileId, variables);
      await args.loadFileContents(args.activeFileId);
      setNotice("Encrypted and saved new version.");
    });

  const importRawToFile = (rawContent: string) =>
    runAction(async () => {
      if (!args.activeFileId) return;
      await importProjectRawEnv(args.slug, args.activeFileId, rawContent);
      await args.loadFileContents(args.activeFileId);
      setNotice("Imported and encrypted variables.");
    });

  const downloadExport = (format: "env" | "example") =>
    runAction(async () => {
      if (!args.activeFileId) return;
      const res = await exportProjectEnvFile(args.slug, args.activeFileId, format);
      downloadTextFile(res.fileName, res.content);
    });

  const rollbackFile = (versionNumber: number) =>
    runAction(async () => {
      if (!args.activeFileId) return;
      await rollbackProjectEnvVersion(args.slug, args.activeFileId, versionNumber);
      await args.loadFileContents(args.activeFileId);
      setNotice(`Restored snapshot v${versionNumber}.`);
    });

  return {
    saving,
    notice,
    errorMessage,
    createFolderFile,
    saveCurrentFile,
    importRawToFile,
    downloadExport,
    rollbackFile
  };
}
