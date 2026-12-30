import { randomBytes } from "node:crypto";
import { chmod, mkdir, readFile, rename, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import type { EnvDiffSummary, EnvEntry } from "@env-guard/crypto";
import {
  computeEnvDiff,
  parseEnvContent,
  serializeEnvEntries,
  serializeEnvExample
} from "@env-guard/crypto";
import { assertSafeRealPath, resolveSafeEnvPath } from "./path-guard.js";
import type { EnvSyncService, WriteSyncResult } from "./types.js";

const SECRET_FILE_MODE = 0o600;

async function readTextIfExists(filePath: string): Promise<string | null> {
  try {
    return await readFile(filePath, "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return null;
    }
    throw error;
  }
}

async function writeFileAtomically(filePath: string, content: string, mode: number): Promise<void> {
  const suffix = randomBytes(6).toString("hex");
  const tempPath = `${filePath}.${suffix}.tmp`;
  try {
    await writeFile(tempPath, content, { encoding: "utf8", mode, flag: "wx" });
    await chmod(tempPath, mode);
    await rename(tempPath, filePath);
  } catch (error) {
    await unlink(tempPath).catch(() => {});
    throw error;
  }
}

export class LocalEnvSyncService implements EnvSyncService {
  constructor(private readonly workspaceRoot: string) {}

  async readLocalEntries(folderPath: string, fileName: string): Promise<EnvEntry[]> {
    const targetPath = resolveSafeEnvPath(this.workspaceRoot, folderPath, fileName);
    await assertSafeRealPath(this.workspaceRoot, targetPath);
    const existing = await readTextIfExists(targetPath);
    if (existing === null) {
      throw new Error(`Local env file does not exist: ${folderPath}/${fileName}`);
    }
    return parseEnvContent(existing);
  }

  async diffAgainstRemote(
    folderPath: string,
    fileName: string,
    remoteVariables: EnvEntry[]
  ): Promise<{ targetPath: string; existsLocally: boolean; diff: EnvDiffSummary }> {
    const targetPath = resolveSafeEnvPath(this.workspaceRoot, folderPath, fileName);
    await assertSafeRealPath(this.workspaceRoot, targetPath);
    const existing = await readTextIfExists(targetPath);
    const localEntries = existing === null ? [] : parseEnvContent(existing);
    return {
      targetPath,
      existsLocally: existing !== null,
      diff: computeEnvDiff(remoteVariables, localEntries)
    };
  }

  async syncRemoteToLocal(
    folderPath: string,
    fileName: string,
    remoteVariables: EnvEntry[]
  ): Promise<WriteSyncResult> {
    const targetPath = resolveSafeEnvPath(this.workspaceRoot, folderPath, fileName);
    await assertSafeRealPath(this.workspaceRoot, targetPath);
    await mkdir(path.dirname(targetPath), { recursive: true });

    let backupPath: string | null = null;
    const existing = await readTextIfExists(targetPath);
    if (existing !== null) {
      backupPath = `${targetPath}.bak`;
      await assertSafeRealPath(this.workspaceRoot, backupPath);
      await writeFileAtomically(backupPath, existing, SECRET_FILE_MODE);
    }

    await writeFileAtomically(targetPath, serializeEnvEntries(remoteVariables), SECRET_FILE_MODE);
    return { targetPath, backupPath, variableCount: remoteVariables.length };
  }

  async writeEnvExample(folderPath: string, remoteVariables: EnvEntry[]): Promise<string> {
    const targetPath = resolveSafeEnvPath(this.workspaceRoot, folderPath, ".env.example");
    await assertSafeRealPath(this.workspaceRoot, targetPath);
    await mkdir(path.dirname(targetPath), { recursive: true });
    await writeFileAtomically(targetPath, serializeEnvExample(remoteVariables), 0o644);
    return targetPath;
  }
}
