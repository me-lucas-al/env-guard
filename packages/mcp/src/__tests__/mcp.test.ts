import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { LocalEnvSyncService } from "../file-sync.js";
import { resolveSafeEnvPath } from "../path-guard.js";

const tempDirs: string[] = [];

afterEach(async () => {
  for (const dir of tempDirs.splice(0)) {
    await rm(dir, { recursive: true, force: true });
  }
});

describe("resolveSafeEnvPath", () => {
  it("allows valid nested folders and .env file names", () => {
    const root = path.resolve("/workspace/demo");
    const resolved = resolveSafeEnvPath(root, "apps/web", ".env.local");

    expect(resolved).toBe(path.join(root, "apps", "web", ".env.local"));
  });

  it("blocks path traversal and non-.env file names", () => {
    const root = path.resolve("/workspace/demo");

    expect(() => resolveSafeEnvPath(root, "../../etc", ".env")).toThrow();
    expect(() => resolveSafeEnvPath(root, "/etc", ".env")).toThrow();
    expect(() => resolveSafeEnvPath(root, "apps/web", "secrets.txt")).toThrow();
  });
});

describe("LocalEnvSyncService", () => {
  it("rejects readLocalEntries when target file does not exist", async () => {
    const workspace = await mkdtemp(path.join(os.tmpdir(), "env-guard-mcp-"));
    tempDirs.push(workspace);
    const service = new LocalEnvSyncService(workspace);

    await expect(service.readLocalEntries(".", ".env")).rejects.toThrow("does not exist");
  });

  it("creates atomic .env.bak backup before overwriting and computes key diffs", async () => {
    const workspace = await mkdtemp(path.join(os.tmpdir(), "env-guard-mcp-"));
    tempDirs.push(workspace);
    const service = new LocalEnvSyncService(workspace);

    const existingPath = path.join(workspace, ".env");
    await writeFile(existingPath, "PORT=3000\nOLD_KEY=legacy\n", "utf8");

    const remote = [
      { key: "PORT", value: "4000" },
      { key: "DATABASE_URL", value: "postgres://local/db", description: "Primary database" }
    ];

    const diffResult = await service.diffAgainstRemote(".", ".env", remote);
    expect(diffResult.diff).toEqual({
      missingLocally: ["DATABASE_URL"],
      extraLocally: ["OLD_KEY"],
      changed: ["PORT"],
      unchangedCount: 0
    });

    const syncResult = await service.syncRemoteToLocal(".", ".env", remote);
    expect(syncResult.backupPath).toBe(`${existingPath}.bak`);
    expect(await readFile(syncResult.backupPath!, "utf8")).toBe("PORT=3000\nOLD_KEY=legacy\n");
    expect(await readFile(existingPath, "utf8")).toContain("DATABASE_URL=postgres://local/db");

    const examplePath = await service.writeEnvExample("apps/api", remote);
    expect(await readFile(examplePath, "utf8")).toContain("# Primary database\nDATABASE_URL=");
  });
});
