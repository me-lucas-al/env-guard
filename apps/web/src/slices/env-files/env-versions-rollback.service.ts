import { NotFoundError } from "@/shared/errors/app-error";
import type { AuditRepository } from "@/slices/audit/audit.repository";
import type { AuthUser } from "@/slices/auth/auth.repository";
import type { ProjectAccessService } from "@/slices/projects/project-access.service";
import type { ProjectUnlockGuardService } from "@/slices/projects/project-unlock-guard.service";
import type { EnvCryptoMapper } from "./env-crypto-mapper";
import type { EnvFileRepository, EnvVersionRepository } from "./env-files.repository";
import type { SnapshotWriter } from "./snapshot-writer";

export class EnvVersionsRollbackService {
  constructor(
    private readonly fileRepository: EnvFileRepository,
    private readonly versionRepository: EnvVersionRepository,
    private readonly cryptoMapper: EnvCryptoMapper,
    private readonly snapshotWriter: SnapshotWriter,
    private readonly accessService: ProjectAccessService,
    private readonly unlockGuard: ProjectUnlockGuardService,
    private readonly auditRepository: AuditRepository
  ) {}

  async rollbackToVersion(
    actor: AuthUser,
    slug: string,
    fileId: string,
    unlockToken: string | null,
    targetVersion: number
  ): Promise<{ version: number; restoredFrom: number }> {
    const access = await this.accessService.requireProjectAccess(actor, slug);
    const file = await this.fileRepository.findFileById(fileId, access.project.id);
    if (!file) {
      throw new NotFoundError("Arquivo .env não encontrado");
    }
    this.accessService.assertEnvironmentAccess(access, file.environment, true);
    await this.unlockGuard.assertProjectUnlocked(actor.id, access.project.id, unlockToken);

    const targetSnapshot = await this.versionRepository.findVersion(file.id, targetVersion);
    if (!targetSnapshot) {
      throw new NotFoundError(`Versão v${targetVersion} não encontrada`);
    }

    const restored = this.cryptoMapper.decryptSnapshot(access.project.id, file.id, targetSnapshot);
    const nextVersion = file.currentVersion + 1;
    await this.snapshotWriter.replaceAndSnapshot({
      projectId: access.project.id,
      fileId: file.id,
      nextVersion,
      variables: restored,
      createdBy: actor.id
    });
    await this.auditRepository.recordEvent({
      actorUserId: actor.id,
      projectId: access.project.id,
      source: "WEB",
      action: "ENV_ROLLBACK",
      metadata: {
        environment: file.environment,
        folderPath: file.folderPath,
        fileName: file.fileName,
        restoredFrom: targetVersion,
        newVersion: nextVersion
      }
    });
    return { version: nextVersion, restoredFrom: targetVersion };
  }
}
