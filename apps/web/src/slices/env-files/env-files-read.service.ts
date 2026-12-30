import { serializeEnvEntries, serializeEnvExample } from "@env-guard/crypto";
import { NotFoundError } from "@/shared/errors/app-error";
import type { AuditRepository } from "@/slices/audit/audit.repository";
import type { AuthUser } from "@/slices/auth/auth.repository";
import type { ProjectAccessService } from "@/slices/projects/project-access.service";
import type { ProjectUnlockGuardService } from "@/slices/projects/project-unlock-guard.service";
import type { DecryptedEnvVariable, EnvCryptoMapper } from "./env-crypto-mapper";
import type { EnvFileMeta, EnvFileRepository } from "./env-files.repository";
import type { EnvVariablesRepository } from "./env-variables.repository";

export class EnvFilesReadService {
  constructor(
    private readonly fileRepository: EnvFileRepository,
    private readonly variablesRepository: EnvVariablesRepository,
    private readonly cryptoMapper: EnvCryptoMapper,
    private readonly accessService: ProjectAccessService,
    private readonly unlockGuard: ProjectUnlockGuardService,
    private readonly auditRepository: AuditRepository
  ) {}

  async listProjectFiles(actor: AuthUser, slug: string): Promise<EnvFileMeta[]> {
    const access = await this.accessService.requireProjectAccess(actor, slug);
    return this.fileRepository.listFilesByProject(access.project.id, access.allowedEnvironments);
  }

  async getDecryptedFile(
    actor: AuthUser,
    slug: string,
    fileId: string,
    unlockToken: string | null
  ): Promise<{ file: EnvFileMeta; variables: DecryptedEnvVariable[]; expiresAt: string }> {
    const access = await this.accessService.requireProjectAccess(actor, slug);
    const file = await this.fileRepository.findFileById(fileId, access.project.id);
    if (!file) {
      throw new NotFoundError("Arquivo .env não encontrado");
    }
    this.accessService.assertEnvironmentAccess(access, file.environment, false);
    const expiresAt = await this.unlockGuard.assertProjectUnlocked(
      actor.id,
      access.project.id,
      unlockToken
    );

    const encrypted = await this.variablesRepository.listEncryptedVariables(file.id);
    const variables = this.cryptoMapper.decryptVariables(access.project.id, file.id, encrypted);

    await this.auditRepository.recordEvent({
      actorUserId: actor.id,
      projectId: access.project.id,
      source: "WEB",
      action: "ENV_FILE_VIEWED",
      metadata: {
        environment: file.environment,
        folderPath: file.folderPath,
        fileName: file.fileName
      }
    });

    return { file, variables, expiresAt: expiresAt.toISOString() };
  }

  async exportFileContent(
    actor: AuthUser,
    slug: string,
    fileId: string,
    unlockToken: string | null,
    format: "env" | "example"
  ): Promise<{ fileName: string; content: string }> {
    const { file, variables } = await this.getDecryptedFile(actor, slug, fileId, unlockToken);
    const content =
      format === "example" ? serializeEnvExample(variables) : serializeEnvEntries(variables);
    return { fileName: format === "example" ? ".env.example" : file.fileName, content };
  }
}
