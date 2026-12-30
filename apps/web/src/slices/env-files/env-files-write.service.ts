import type { EnvironmentType } from "@env-guard/db";
import { ConflictError, NotFoundError } from "@/shared/errors/app-error";
import type { AuditRepository } from "@/slices/audit/audit.repository";
import type { AuthUser } from "@/slices/auth/auth.repository";
import type { ProjectAccessService } from "@/slices/projects/project-access.service";
import type { ProjectUnlockGuardService } from "@/slices/projects/project-unlock-guard.service";
import type { EnvFileMeta, EnvFileRepository } from "./env-files.repository";
import type { SnapshotWriter } from "./snapshot-writer";

export class EnvFilesWriteService {
  constructor(
    private readonly fileRepository: EnvFileRepository,
    private readonly snapshotWriter: SnapshotWriter,
    private readonly accessService: ProjectAccessService,
    private readonly unlockGuard: ProjectUnlockGuardService,
    private readonly auditRepository: AuditRepository
  ) {}

  async createEnvFile(
    actor: AuthUser,
    slug: string,
    unlockToken: string | null,
    input: { environment: EnvironmentType; folderPath: string; fileName: string }
  ): Promise<EnvFileMeta> {
    const access = await this.accessService.requireProjectAccess(actor, slug);
    this.accessService.assertEnvironmentAccess(access, input.environment, true);
    await this.unlockGuard.assertProjectUnlocked(actor.id, access.project.id, unlockToken);

    const existing = await this.fileRepository.findFileByPath(
      access.project.id,
      input.environment,
      input.folderPath,
      input.fileName
    );
    if (existing) {
      throw new ConflictError(`O arquivo '${input.folderPath}/${input.fileName}' já existe`);
    }
    const envId = await this.fileRepository.findEnvironmentId(access.project.id, input.environment);
    if (!envId) {
      throw new NotFoundError("Ambiente não encontrado");
    }

    const fileId = await this.fileRepository.createFile(envId, input.folderPath, input.fileName);
    await this.snapshotWriter.writeInitialSnapshot(access.project.id, fileId, actor.id);
    await this.auditRepository.recordEvent({
      actorUserId: actor.id,
      projectId: access.project.id,
      source: "WEB",
      action: "ENV_FILE_CREATED",
      metadata: input
    });

    const created = await this.fileRepository.findFileById(fileId, access.project.id);
    if (!created) {
      throw new NotFoundError("Não foi possível carregar o arquivo .env criado");
    }
    return created;
  }

  async deleteEnvFile(
    actor: AuthUser,
    slug: string,
    fileId: string,
    unlockToken: string | null
  ): Promise<void> {
    const access = await this.accessService.requireProjectAccess(actor, slug);
    const file = await this.fileRepository.findFileById(fileId, access.project.id);
    if (!file) {
      throw new NotFoundError("Arquivo .env não encontrado");
    }
    this.accessService.assertEnvironmentAccess(access, file.environment, true);
    await this.unlockGuard.assertProjectUnlocked(actor.id, access.project.id, unlockToken);
    await this.fileRepository.deleteFile(file.id);
    await this.auditRepository.recordEvent({
      actorUserId: actor.id,
      projectId: access.project.id,
      source: "WEB",
      action: "ENV_FILE_DELETED",
      metadata: {
        environment: file.environment,
        folderPath: file.folderPath,
        fileName: file.fileName
      }
    });
  }
}
