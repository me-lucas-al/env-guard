import { getSessionTtlMs, isOpenRegistrationEnabled } from "@/shared/lib/env-config";
import { AuditService } from "@/slices/audit/audit.service";
import { AuthService } from "@/slices/auth/auth.service";
import { SessionIssuerService } from "@/slices/auth/session-issuer.service";
import { GlobalSearchService } from "@/slices/search/search.service";
import { TeamService } from "@/slices/team/team.service";
import { buildEnvServices } from "./env-services";
import { buildInfrastructure } from "./repositories";
import { buildProjectAndMcpServices } from "./security-services";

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
    infra.loginRateLimiter,
    infra.accountLoginRateLimiter,
    infra.registerRateLimiter,
    infra.auditRepository,
    isOpenRegistrationEnabled()
  );
  const securityServices = buildProjectAndMcpServices(infra);
  const envServices = buildEnvServices(
    infra,
    securityServices.projectAccessService,
    securityServices.projectUnlockGuardService
  );
  const globalSearchService = new GlobalSearchService(
    infra.searchRepository,
    infra.projectRepository
  );
  const teamService = new TeamService(infra.teamRepository, infra.auditRepository);
  const auditService = new AuditService(infra.auditRepository, securityServices.projectsService);

  return {
    auditRepository: infra.auditRepository,
    auditService,
    authService,
    ...securityServices,
    ...envServices,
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
