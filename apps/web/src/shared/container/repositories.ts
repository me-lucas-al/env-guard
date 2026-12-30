import { Argon2PasswordHasher, HkdfAesGcmCipher, Sha256TokenGenerator } from "@env-guard/crypto";
import { createDatabaseClient, createDatabasePool } from "@env-guard/db";
import { getMasterKeyHex } from "@/shared/lib/env-config";
import { SlidingWindowRateLimiter } from "@/shared/security/rate-limiter";
import { DrizzleAuditRepository } from "@/slices/audit/audit.drizzle-repository";
import { DrizzleAuthRepository } from "@/slices/auth/auth.drizzle-repository";
import { EnvCryptoMapper } from "@/slices/env-files/env-crypto-mapper";
import { DrizzleEnvFileRepository } from "@/slices/env-files/env-files.drizzle-repository";
import { DrizzleEnvVariablesRepository } from "@/slices/env-files/env-variables.drizzle-repository";
import { DrizzleEnvVersionRepository } from "@/slices/env-files/env-versions.drizzle-repository";
import { SnapshotWriter } from "@/slices/env-files/snapshot-writer";
import { DrizzleMcpTokenRepository } from "@/slices/mcp-tokens/mcp-tokens.drizzle-repository";
import { DrizzleProjectRepository } from "@/slices/projects/projects.drizzle-repository";
import { DrizzleUnlockSessionRepository } from "@/slices/projects/unlock-sessions.drizzle-repository";
import { DrizzleSearchRepository } from "@/slices/search/search.drizzle-repository";
import { DrizzleTeamRepository } from "@/slices/team/team.drizzle-repository";

export function buildInfrastructure() {
  const pool = createDatabasePool();
  const db = createDatabaseClient(pool);
  const passwordHasher = new Argon2PasswordHasher();
  const tokenGenerator = new Sha256TokenGenerator();
  const envelopeCipher = new HkdfAesGcmCipher(getMasterKeyHex());
  const loginRateLimiter = new SlidingWindowRateLimiter(5, 5 * 60 * 1000);
  const accountLoginRateLimiter = new SlidingWindowRateLimiter(20, 15 * 60 * 1000);
  const registerRateLimiter = new SlidingWindowRateLimiter(5, 15 * 60 * 1000);
  const unlockRateLimiter = new SlidingWindowRateLimiter(5, 5 * 60 * 1000);
  const mcpRateLimiter = new SlidingWindowRateLimiter(20, 5 * 60 * 1000);

  const auditRepository = new DrizzleAuditRepository(db);
  const authRepository = new DrizzleAuthRepository(db);
  const projectRepository = new DrizzleProjectRepository(db);
  const unlockSessionRepository = new DrizzleUnlockSessionRepository(db);
  const envFileRepository = new DrizzleEnvFileRepository(db);
  const envVariablesRepository = new DrizzleEnvVariablesRepository(db);
  const envVersionRepository = new DrizzleEnvVersionRepository(db);
  const mcpTokenRepository = new DrizzleMcpTokenRepository(db);
  const searchRepository = new DrizzleSearchRepository(db);
  const teamRepository = new DrizzleTeamRepository(db);
  const cryptoMapper = new EnvCryptoMapper(envelopeCipher);
  const snapshotWriter = new SnapshotWriter(
    envVariablesRepository,
    envVersionRepository,
    cryptoMapper
  );

  return {
    passwordHasher,
    tokenGenerator,
    loginRateLimiter,
    accountLoginRateLimiter,
    registerRateLimiter,
    unlockRateLimiter,
    mcpRateLimiter,
    auditRepository,
    authRepository,
    projectRepository,
    unlockSessionRepository,
    envFileRepository,
    envVariablesRepository,
    envVersionRepository,
    mcpTokenRepository,
    searchRepository,
    teamRepository,
    cryptoMapper,
    snapshotWriter
  };
}
