"use client";

import { useVaultActionRunner } from "@/hooks/use-vault-action-runner";
import { downloadTextFile } from "@/shared/http/download-text-file";
import { formatEnvFileDisplayPath } from "@/shared/lib/env-display";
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
  const { saving, notice, setNotice, errorMessage, clearMessages, runAction } =
    useVaultActionRunner(args.onVaultLocked);

  const runFileMutation = (work: (fileId: string) => Promise<unknown>, successMessage: string) =>
    runAction(async () => {
      if (!args.activeFileId) return;
      const fileId = args.activeFileId;
      await work(fileId);
      await Promise.all([args.loadFileContents(fileId), args.loadMetadata()]);
      setNotice(successMessage);
    });

  const createFolderFile = (folderPath: string, fileName: string) =>
    runAction(async () => {
      const res = await createProjectEnvFile(args.slug, args.activeEnv, folderPath, fileName);
      await args.loadMetadata();
      args.setActiveFileId(res.file.id);
      setNotice(`Arquivo ${formatEnvFileDisplayPath(folderPath, fileName)} adicionado.`);
    });

  const saveCurrentFile = () => {
    const valid = args.variables.filter((item) => item.key.trim().length > 0);
    return runFileMutation(
      (id) => saveProjectEnvVariables(args.slug, id, valid),
      "Nova versão criptografada e salva."
    );
  };

  const importRawToFile = (rawContent: string) =>
    runFileMutation(
      (id) => importProjectRawEnv(args.slug, id, rawContent),
      "Variáveis importadas e criptografadas."
    );

  const rollbackFile = (versionNumber: number) =>
    runFileMutation(
      (id) => rollbackProjectEnvVersion(args.slug, id, versionNumber),
      `Versão v${versionNumber} restaurada.`
    );

  const downloadExport = (format: "env" | "example") =>
    runAction(async () => {
      if (!args.activeFileId) return;
      const res = await exportProjectEnvFile(args.slug, args.activeFileId, format);
      downloadTextFile(res.fileName, res.content);
    });

  return {
    saving,
    notice,
    errorMessage,
    clearMessages,
    createFolderFile,
    saveCurrentFile,
    importRawToFile,
    downloadExport,
    rollbackFile
  };
}
