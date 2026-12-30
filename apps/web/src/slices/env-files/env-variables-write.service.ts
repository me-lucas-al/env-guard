import { parseEnvContent } from "@env-guard/crypto";
import { NotFoundError, ValidationError } from "@/shared/errors/app-error";
import type { AuditRepository } from "@/slices/audit/audit.repository";
import type { AuthUser } from "@/slices/auth/auth.repository";
import type { ProjectAccessService } from "@/slices/projects/project-access.service";
import type { ProjectUnlockGuardService } from "@/slices/projects/project-unlock-guard.service";
import type { DecryptedEnvVariable } from "./env-crypto-mapper";
import type { EnvFileRepository } from "./env-files.repository";
import type { SnapshotWriter } from "./snapshot-writer";

export class EnvVariablesWriteService {
  constructor(
    private readonly fileRepository: EnvFileRepository,
    private readonly snapshotWriter: SnapshotWriter,
    private readonly accessService: ProjectAccessService,
    private readonly unlockGuard: ProjectUnlockGuardService,
    private readonly auditRepository: AuditRepository
  ) {}

  async saveVariables(
    actor: AuthUser,
    slug: string,
    fileId: string,
    unlockToken: string | null,
    variables: DecryptedEnvVariable[]
  ): Promise<{ version: number; variableCount: number }> {
    const access = await this.accessService.requireProjectAccess(actor, slug);
    const file = await this.fileRepository.findFileById(fileId, access.project.id);
    if (!file) {
      throw new NotFoundError("Arquivo .env não encontrado");
    }
    this.accessService.assertEnvironmentAccess(access, file.environment, true);
    await this.unlockGuard.assertProjectUnlocked(actor.id, access.project.id, unlockToken);

    if (new Set(variables.map((item) => item.key)).size !== variables.length) {
      throw new ValidationError("Chaves de variáveis duplicadas não são permitidas");
    }

    const nextVersion = file.currentVersion + 1;
    await this.snapshotWriter.replaceAndSnapshot({
      projectId: access.project.id,
      fileId: file.id,
      nextVersion,
      variables,
      createdBy: actor.id
    });
    await this.auditRepository.recordEvent({
      actorUserId: actor.id,
      projectId: access.project.id,
      source: "WEB",
      action: "ENV_FILE_UPDATED",
      metadata: {
        environment: file.environment,
        folderPath: file.folderPath,
        fileName: file.fileName,
        version: nextVersion,
        variableCount: variables.length
      }
    });
    return { version: nextVersion, variableCount: variables.length };
  }

  async importRawContent(
    actor: AuthUser,
    slug: string,
    fileId: string,
    unlockToken: string | null,
    rawContent: string
  ): Promise<{ version: number; variableCount: number }> {
    let parsed;
    try {
      parsed = parseEnvContent(rawContent);
    } catch (error) {
      const rawMessage = error instanceof Error ? error.message : "";
      const translated = rawMessage.startsWith("Invalid environment variable key:")
        ? rawMessage.replace(
            "Invalid environment variable key:",
            "Chave de variável de ambiente inválida:"
          )
        : "Sintaxe .env inválida";
      throw new ValidationError(translated);
    }
    return this.saveVariables(
      actor,
      slug,
      fileId,
      unlockToken,
      parsed.map((item) => ({ key: item.key, value: item.value, description: "" }))
    );
  }
}
