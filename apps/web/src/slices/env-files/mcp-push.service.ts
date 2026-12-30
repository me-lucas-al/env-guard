import type { EnvironmentType } from "@env-guard/db";
import { ForbiddenError, NotFoundError, ValidationError } from "@/shared/errors/app-error";
import type { AuditRepository } from "@/slices/audit/audit.repository";
import type { VerifiedMcpToken } from "@/slices/mcp-tokens/mcp-tokens.repository";
import type { DecryptedEnvVariable } from "./env-crypto-mapper";
import type { EnvFileRepository } from "./env-files.repository";
import type { SnapshotWriter } from "./snapshot-writer";

export class McpPushService {
  constructor(
    private readonly fileRepository: EnvFileRepository,
    private readonly snapshotWriter: SnapshotWriter,
    private readonly auditRepository: AuditRepository
  ) {}

  async pushEnvFile(
    token: VerifiedMcpToken,
    input: {
      projectSlug: string;
      environment: EnvironmentType;
      folderPath: string;
      fileName: string;
      variables: DecryptedEnvVariable[];
    }
  ): Promise<{ fileId: string; version: number; variableCount: number }> {
    if (token.projectSlug !== input.projectSlug) {
      throw new ForbiddenError("Token MCP não possui escopo para este projeto");
    }
    if (!token.scopes.includes("write")) {
      throw new ForbiddenError("Token MCP não possui escopo de escrita ('write')");
    }
    if (!token.allowedEnvironments.includes(input.environment)) {
      throw new ForbiddenError(`Token MCP não pode gravar no ambiente '${input.environment}'`);
    }
    if (new Set(input.variables.map((item) => item.key)).size !== input.variables.length) {
      throw new ValidationError("Chaves de variáveis duplicadas não são permitidas");
    }

    let file = await this.fileRepository.findFileByPath(
      token.projectId,
      input.environment,
      input.folderPath,
      input.fileName
    );
    let nextVersion = 1;
    if (!file) {
      const envId = await this.fileRepository.findEnvironmentId(token.projectId, input.environment);
      if (!envId) {
        throw new NotFoundError("Ambiente não encontrado");
      }
      const createdId = await this.fileRepository.createFile(
        envId,
        input.folderPath,
        input.fileName
      );
      file = await this.fileRepository.findFileById(createdId, token.projectId);
    } else {
      nextVersion = file.currentVersion + 1;
    }
    if (!file) {
      throw new NotFoundError("Não foi possível resolver o arquivo .env");
    }

    await this.snapshotWriter.replaceAndSnapshot({
      projectId: token.projectId,
      fileId: file.id,
      nextVersion,
      variables: input.variables,
      createdBy: token.userId
    });
    await this.auditRepository.recordEvent({
      actorUserId: token.userId,
      projectId: token.projectId,
      source: "MCP",
      action: "MCP_PUSH",
      metadata: {
        environment: input.environment,
        folderPath: input.folderPath,
        fileName: input.fileName,
        version: nextVersion,
        variableCount: input.variables.length
      }
    });
    return { fileId: file.id, version: nextVersion, variableCount: input.variables.length };
  }
}
