import type { EnvironmentType } from "@env-guard/db";
import { ForbiddenError, NotFoundError } from "@/shared/errors/app-error";
import type { AuditRepository } from "@/slices/audit/audit.repository";
import type { VerifiedMcpToken } from "@/slices/mcp-tokens/mcp-tokens.repository";
import type { EnvCryptoMapper } from "./env-crypto-mapper";
import type { EnvFileMeta, EnvFileRepository } from "./env-files.repository";
import type { EnvVariablesRepository } from "./env-variables.repository";

export class McpPullService {
  constructor(
    private readonly fileRepository: EnvFileRepository,
    private readonly variablesRepository: EnvVariablesRepository,
    private readonly cryptoMapper: EnvCryptoMapper,
    private readonly auditRepository: AuditRepository
  ) {}

  async listAuthorizedFiles(
    token: VerifiedMcpToken,
    projectSlug: string,
    environment?: EnvironmentType
  ): Promise<EnvFileMeta[]> {
    if (token.projectSlug !== projectSlug) {
      throw new ForbiddenError("Token MCP não possui escopo para este projeto");
    }
    const targetEnvs = environment
      ? token.allowedEnvironments.filter((item) => item === environment)
      : token.allowedEnvironments;
    if (environment && targetEnvs.length === 0) {
      throw new ForbiddenError(`Token MCP não pode acessar o ambiente '${environment}'`);
    }
    return this.fileRepository.listFilesByProject(token.projectId, targetEnvs);
  }

  async pullEnvFile(
    token: VerifiedMcpToken,
    projectSlug: string,
    environment: EnvironmentType,
    folderPath: string,
    fileName: string,
    mode: "sync" | "diff" = "sync"
  ) {
    if (token.projectSlug !== projectSlug) {
      throw new ForbiddenError("Token MCP não possui escopo para este projeto");
    }
    if (!token.allowedEnvironments.includes(environment)) {
      throw new ForbiddenError(`Token MCP não pode acessar o ambiente '${environment}'`);
    }
    const file = await this.fileRepository.findFileByPath(
      token.projectId,
      environment,
      folderPath,
      fileName
    );
    if (!file) {
      throw new NotFoundError(
        `Arquivo .env '${folderPath}/${fileName}' não encontrado em '${environment}'`
      );
    }
    const encrypted = await this.variablesRepository.listEncryptedVariables(file.id);
    const variables = this.cryptoMapper.decryptVariables(token.projectId, file.id, encrypted);
    await this.auditRepository.recordEvent({
      actorUserId: token.userId,
      projectId: token.projectId,
      source: "MCP",
      action: mode === "diff" ? "MCP_DIFF" : "MCP_SYNC",
      metadata: { environment, folderPath, fileName, version: file.currentVersion }
    });
    return {
      fileId: file.id,
      projectSlug: token.projectSlug,
      environment,
      folderPath: file.folderPath,
      fileName: file.fileName,
      version: file.currentVersion,
      variables
    };
  }
}
