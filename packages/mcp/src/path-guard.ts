import { lstat, realpath } from "node:fs/promises";
import path from "node:path";

const SAFE_FILE_NAME_PATTERN = /^\.env(\.[A-Za-z0-9_-]+)*$/;

function containsUnsafePathSegments(segment: string): boolean {
  if (segment.includes("\0") || path.isAbsolute(segment) || /^[A-Za-z]:/.test(segment)) {
    return true;
  }
  return segment
    .replace(/\\/g, "/")
    .split("/")
    .some((part) => part === "..");
}

function isWithinDirectory(rootPath: string, candidatePath: string): boolean {
  const relative = path.relative(rootPath, candidatePath);
  return !relative.startsWith("..") && !path.isAbsolute(relative);
}

async function resolveNearestExistingAncestor(targetPath: string): Promise<string> {
  let current = targetPath;
  while (true) {
    try {
      return await realpath(current);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
        throw error;
      }
      const parent = path.dirname(current);
      if (parent === current) {
        return current;
      }
      current = parent;
    }
  }
}

export function resolveSafeEnvPath(
  workspaceRoot: string,
  folderPath: string,
  fileName: string
): string {
  const cleanFolder = folderPath.trim() || ".";
  const cleanFileName = fileName.trim();

  if (!SAFE_FILE_NAME_PATTERN.test(cleanFileName)) {
    throw new Error(`Unsafe env file name rejected: ${cleanFileName}`);
  }
  if (containsUnsafePathSegments(cleanFolder) || containsUnsafePathSegments(cleanFileName)) {
    throw new Error(`Path traversal rejected for: ${cleanFolder}/${cleanFileName}`);
  }

  const normalizedRoot = path.resolve(workspaceRoot);
  const resolvedTarget = path.resolve(normalizedRoot, cleanFolder, cleanFileName);
  if (!isWithinDirectory(normalizedRoot, resolvedTarget)) {
    throw new Error(`Resolved path escapes workspace root: ${resolvedTarget}`);
  }
  return resolvedTarget;
}

export async function assertSafeRealPath(workspaceRoot: string, targetPath: string): Promise<void> {
  const realRoot = await realpath(path.resolve(workspaceRoot));
  const realAncestor = await resolveNearestExistingAncestor(path.dirname(targetPath));
  if (!isWithinDirectory(realRoot, realAncestor)) {
    throw new Error(`Symlink escape detected outside workspace root: ${targetPath}`);
  }
  try {
    const stats = await lstat(targetPath);
    if (stats.isSymbolicLink()) {
      throw new Error(`Refusing to read or overwrite symlink target: ${targetPath}`);
    }
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      throw error;
    }
  }
}
