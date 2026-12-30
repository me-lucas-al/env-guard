import { computeEnvDiff } from "@env-guard/crypto";
import { NotFoundError } from "@/shared/errors/app-error";
import type { AuthUser } from "@/slices/auth/auth.repository";
import type { ProjectAccessService } from "@/slices/projects/project-access.service";
import type { ProjectUnlockGuardService } from "@/slices/projects/project-unlock-guard.service";
import type { EnvCryptoMapper } from "./env-crypto-mapper";
import type { EnvFileRepository, EnvVersionRepository } from "./env-files.repository";

export interface VersionHistoryItem {
  versionNumber: number;
  createdByName: string | null;
  createdAt: string;
  variableCount: number;
  keys: string[];
  addedKeys: string[];
  removedKeys: string[];
  changedKeys: string[];
}

export class EnvVersionsReadService {
  constructor(
    private readonly fileRepository: EnvFileRepository,
    private readonly versionRepository: EnvVersionRepository,
    private readonly cryptoMapper: EnvCryptoMapper,
    private readonly accessService: ProjectAccessService,
    private readonly unlockGuard: ProjectUnlockGuardService
  ) {}

  async listHistory(
    actor: AuthUser,
    slug: string,
    fileId: string,
    unlockToken: string | null
  ): Promise<VersionHistoryItem[]> {
    const access = await this.accessService.requireProjectAccess(actor, slug);
    const file = await this.fileRepository.findFileById(fileId, access.project.id);
    if (!file) {
      throw new NotFoundError("Arquivo .env não encontrado");
    }
    this.accessService.assertEnvironmentAccess(access, file.environment, false);
    await this.unlockGuard.assertProjectUnlocked(actor.id, access.project.id, unlockToken);

    const snapshots = await this.versionRepository.listVersions(file.id);
    const decrypted = snapshots.map((snap) => ({
      snap,
      entries: this.cryptoMapper.decryptSnapshot(access.project.id, file.id, snap)
    }));

    return decrypted.map((current, index) => {
      const previous = decrypted[index + 1];
      const diff = previous ? computeEnvDiff(current.entries, previous.entries) : null;
      return {
        versionNumber: current.snap.versionNumber,
        createdByName: current.snap.createdByName,
        createdAt: current.snap.createdAt,
        variableCount: current.entries.length,
        keys: current.entries.map((entry) => entry.key),
        addedKeys: diff ? diff.missingLocally : current.entries.map((entry) => entry.key),
        removedKeys: diff ? diff.extraLocally : [],
        changedKeys: diff ? diff.changed : []
      };
    });
  }
}
