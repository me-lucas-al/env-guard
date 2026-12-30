import type { PasswordHasher } from "@env-guard/crypto";
import { ForbiddenError, UnauthorizedError } from "@/shared/errors/app-error";
import type { RateLimiter } from "@/shared/security/rate-limiter";
import type { AuditRepository } from "@/slices/audit/audit.repository";
import type { AuthRepository, AuthUser } from "./auth.repository";
import type { LoginInput, RegisterInput } from "./auth.schema";
import type { AuthenticatedSession, SessionIssuerService } from "./session-issuer.service";

const DUMMY_ARGON2_HASH =
  "$argon2id$v=19$m=65536,t=3,p=4$c2FsdHNhbHRzYWx0c2FsdA$K7s8s3m8m9v4Z5c2x1n0q2w3e4r5t6y7u8i9o0p1a2s";

export class AuthService {
  constructor(
    private readonly authRepository: AuthRepository,
    private readonly passwordHasher: PasswordHasher,
    private readonly sessionIssuer: SessionIssuerService,
    private readonly loginRateLimiter: RateLimiter,
    private readonly accountLoginRateLimiter: RateLimiter,
    private readonly registerRateLimiter: RateLimiter,
    private readonly auditRepository: AuditRepository,
    private readonly allowOpenRegistration: boolean
  ) {}

  async registerUser(input: RegisterInput, clientIp = "direct"): Promise<AuthenticatedSession> {
    const rateKey = `register:${clientIp}`;
    this.registerRateLimiter.assertAllowed(rateKey);
    this.registerRateLimiter.recordFailure(rateKey);

    if (!this.allowOpenRegistration) {
      const existingCount = await this.authRepository.countUsers();
      if (existingCount > 0) {
        throw new ForbiddenError("O cadastro público está desabilitado");
      }
    }

    const passwordHash = await this.passwordHasher.hashPassword(input.password);
    const user = await this.authRepository.registerUserAtomically({
      name: input.name,
      email: input.email,
      passwordHash,
      allowNonFirstRegistration: this.allowOpenRegistration
    });

    await this.auditRepository.recordEvent({
      actorUserId: user.id,
      projectId: null,
      source: "WEB",
      action: "USER_REGISTERED",
      metadata: { globalRole: user.globalRole }
    });

    return this.sessionIssuer.issueSession(user);
  }

  async authenticateUser(input: LoginInput, clientIp = "direct"): Promise<AuthenticatedSession> {
    const ipEmailKey = `login:${clientIp}:${input.email}`;
    const accountKey = `login-account:${input.email}`;
    this.loginRateLimiter.assertAllowed(ipEmailKey);
    this.accountLoginRateLimiter.assertAllowed(accountKey);

    const stored = await this.authRepository.findUserByEmail(input.email);
    const candidateHash = stored ? stored.passwordHash : DUMMY_ARGON2_HASH;
    const isPasswordValid = await this.passwordHasher.verifyPassword(input.password, candidateHash);

    if (!stored || !isPasswordValid) {
      this.loginRateLimiter.recordFailure(ipEmailKey);
      this.accountLoginRateLimiter.recordFailure(accountKey);
      throw new UnauthorizedError("E-mail ou senha inválidos");
    }

    this.loginRateLimiter.resetKey(ipEmailKey);
    this.accountLoginRateLimiter.resetKey(accountKey);
    const user: AuthUser = {
      id: stored.id,
      name: stored.name,
      email: stored.email,
      globalRole: stored.globalRole
    };

    await this.auditRepository.recordEvent({
      actorUserId: user.id,
      projectId: null,
      source: "WEB",
      action: "USER_LOGIN"
    });

    return this.sessionIssuer.issueSession(user);
  }

  resolveSessionUser(sessionToken: string | null): Promise<AuthUser> {
    return this.sessionIssuer.resolveSessionUser(sessionToken);
  }

  logoutSession(sessionToken: string | null): Promise<void> {
    return this.sessionIssuer.logoutSession(sessionToken);
  }
}
