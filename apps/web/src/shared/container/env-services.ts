import { EnvFilesReadService } from "@/slices/env-files/env-files-read.service";
import { EnvFilesWriteService } from "@/slices/env-files/env-files-write.service";
import { EnvVariablesWriteService } from "@/slices/env-files/env-variables-write.service";
import { EnvVersionsReadService } from "@/slices/env-files/env-versions-read.service";
import { EnvVersionsRollbackService } from "@/slices/env-files/env-versions-rollback.service";
import { McpPullService } from "@/slices/env-files/mcp-pull.service";
import { McpPushService } from "@/slices/env-files/mcp-push.service";
import type { ProjectAccessService } from "@/slices/projects/project-access.service";
import type { ProjectUnlockGuardService } from "@/slices/projects/project-unlock-guard.service";
import type { buildInfrastructure } from "./repositories";

export function buildEnvServices(
  infra: ReturnType<typeof buildInfrastructure>,
  projectAccessService: ProjectAccessService,
  projectUnlockGuardService: ProjectUnlockGuardService
) {
  const envFilesReadService = new EnvFilesReadService(
    infra.envFileRepository,
    infra.envVariablesRepository,
    infra.cryptoMapper,
    projectAccessService,
    projectUnlockGuardService,
    infra.auditRepository
  );
  const envFilesWriteService = new EnvFilesWriteService(
    infra.envFileRepository,
    infra.snapshotWriter,
    projectAccessService,
    projectUnlockGuardService,
    infra.auditRepository
  );
  const envVariablesWriteService = new EnvVariablesWriteService(
    infra.envFileRepository,
    infra.snapshotWriter,
    projectAccessService,
    projectUnlockGuardService,
    infra.auditRepository
  );
  const envVersionsReadService = new EnvVersionsReadService(
    infra.envFileRepository,
    infra.envVersionRepository,
    infra.cryptoMapper,
    projectAccessService,
    projectUnlockGuardService
  );
  const envVersionsRollbackService = new EnvVersionsRollbackService(
    infra.envFileRepository,
    infra.envVersionRepository,
    infra.cryptoMapper,
    infra.snapshotWriter,
    projectAccessService,
    projectUnlockGuardService,
    infra.auditRepository
  );
  const mcpPullService = new McpPullService(
    infra.envFileRepository,
    infra.envVariablesRepository,
    infra.cryptoMapper,
    infra.auditRepository
  );
  const mcpPushService = new McpPushService(
    infra.envFileRepository,
    infra.snapshotWriter,
    infra.auditRepository
  );

  return {
    envFilesReadService,
    envFilesWriteService,
    envVariablesWriteService,
    envVersionsReadService,
    envVersionsRollbackService,
    mcpPullService,
    mcpPushService
  };
}
