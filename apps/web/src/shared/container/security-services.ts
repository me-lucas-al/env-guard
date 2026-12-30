import { getUnlockTtlMs } from "@/shared/lib/env-config";
import { McpTokenVerifierService } from "@/slices/mcp-tokens/mcp-token-verifier.service";
import { McpTokenService } from "@/slices/mcp-tokens/mcp-tokens.service";
import { ProjectAccessService } from "@/slices/projects/project-access.service";
import { ProjectSecretAuthorizer } from "@/slices/projects/project-secret-authorizer.service";
import { ProjectUnlockGuardService } from "@/slices/projects/project-unlock-guard.service";
import { ProjectUnlockService } from "@/slices/projects/project-unlock.service";
import { ProjectsService } from "@/slices/projects/projects.service";
import type { buildInfrastructure } from "./repositories";

type Infra = ReturnType<typeof buildInfrastructure>;

export function buildProjectAndMcpServices(infra: Infra) {
  const projectAccessService = new ProjectAccessService(infra.projectRepository);
  const projectUnlockGuardService = new ProjectUnlockGuardService(
    infra.unlockSessionRepository,
    projectAccessService,
    infra.tokenGenerator
  );
  const secretAuthorizer = new ProjectSecretAuthorizer(
    projectUnlockGuardService,
    infra.authRepository,
    infra.passwordHasher,
    infra.unlockRateLimiter
  );
  const projectUnlockService = new ProjectUnlockService(
    infra.unlockSessionRepository,
    projectAccessService,
    infra.authRepository,
    infra.passwordHasher,
    infra.tokenGenerator,
    infra.unlockRateLimiter,
    infra.auditRepository,
    getUnlockTtlMs()
  );
  const projectsService = new ProjectsService(
    infra.projectRepository,
    projectAccessService,
    infra.auditRepository,
    secretAuthorizer
  );
  const mcpTokenService = new McpTokenService(
    infra.mcpTokenRepository,
    projectAccessService,
    secretAuthorizer,
    infra.tokenGenerator,
    infra.auditRepository
  );
  const mcpTokenVerifierService = new McpTokenVerifierService(
    infra.mcpTokenRepository,
    infra.authRepository,
    projectAccessService,
    infra.tokenGenerator,
    infra.auditRepository,
    infra.mcpRateLimiter
  );

  return {
    projectAccessService,
    projectUnlockGuardService,
    projectUnlockService,
    projectsService,
    mcpTokenService,
    mcpTokenVerifierService
  };
}
