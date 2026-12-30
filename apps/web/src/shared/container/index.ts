import { getSessionTtlMs, getUnlockTtlMs } from "@/shared/lib/env-config";
import { AuditService } from "@/slices/audit/audit.service";
import { AuthService } from "@/slices/auth/auth.service";
import { SessionIssuerService } from "@/slices/auth/session-issuer.service";
import { McpTokenVerifierService } from "@/slices/mcp-tokens/mcp-token-verifier.service";
import { McpTokenService } from "@/slices/mcp-tokens/mcp-tokens.service";
import { ProjectAccessService } from "@/slices/projects/project-access.service";
import { ProjectUnlockGuardService } from "@/slices/projects/project-unlock-guard.service";
import { ProjectUnlockService } from "@/slices/projects/project-unlock.service";
import { ProjectsService } from "@/slices/projects/projects.service";
import { GlobalSearchService } from "@/slices/search/search.service";
import { TeamService } from "@/slices/team/team.service";
import { buildEnvServices } from "./env-services";
import { buildInfrastructure } from "./repositories";

function buildContainer() {
  const infra = buildInfrastructure();
  const sessionIssuer = new SessionIssuerService(
    infra.authRepository,
    infra.tokenGenerator,
    getSessionTtlMs(),
    infra.unlockSessionRepository
  );
  const authService = new AuthService(
    infra.authRepository,
    infra.passwordHasher,
    sessionIssuer,
    infra.rateLimiter,
    infra.auditRepository
  );
  const projectAccessService = new ProjectAccessService(infra.projectRepository);
  const projectUnlockGuardService = new ProjectUnlockGuardService(
    infra.unlockSessionRepository,
    projectAccessService,
    infra.tokenGenerator
  );
  const projectUnlockService = new ProjectUnlockService(
    infra.unlockSessionRepository,
    projectAccessService,
    infra.authRepository,
    infra.passwordHasher,
    infra.tokenGenerator,
    infra.rateLimiter,
    infra.auditRepository,
    getUnlockTtlMs()
  );
  const projectsService = new ProjectsService(
    infra.projectRepository,
    projectAccessService,
    infra.auditRepository
  );
  const envServices = buildEnvServices(infra, projectAccessService, projectUnlockGuardService);
  const mcpTokenService = new McpTokenService(
    infra.mcpTokenRepository,
    projectAccessService,
    infra.tokenGenerator,
    infra.auditRepository
  );
  const mcpTokenVerifierService = new McpTokenVerifierService(
    infra.mcpTokenRepository,
    infra.authRepository,
    projectAccessService,
    infra.tokenGenerator,
    infra.auditRepository
  );
  const globalSearchService = new GlobalSearchService(
    infra.searchRepository,
    infra.projectRepository
  );
  const teamService = new TeamService(infra.teamRepository, infra.auditRepository);
  const auditService = new AuditService(infra.auditRepository, projectsService);

  return {
    auditRepository: infra.auditRepository,
    auditService,
    authService,
    projectAccessService,
    projectUnlockGuardService,
    projectUnlockService,
    projectsService,
    ...envServices,
    mcpTokenService,
    mcpTokenVerifierService,
    globalSearchService,
    teamService
  };
}

export type AppContainer = ReturnType<typeof buildContainer>;
const globalForContainer = globalThis as unknown as { envGuardContainer?: AppContainer };

export function getAppContainer(): AppContainer {
  if (!globalForContainer.envGuardContainer) {
    globalForContainer.envGuardContainer = buildContainer();
  }
  return globalForContainer.envGuardContainer;
}
