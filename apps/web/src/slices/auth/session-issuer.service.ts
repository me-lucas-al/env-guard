import type { TokenGenerator } from "@env-guard/crypto";
import { UnauthorizedError } from "@/shared/errors/app-error";
import type { UnlockSessionRepository } from "@/slices/projects/unlock-sessions.repository";
import type { AuthRepository, AuthUser } from "./auth.repository";

export interface AuthenticatedSession {
  user: AuthUser;
  sessionToken: string;
  expiresAt: Date;
}

export class SessionIssuerService {
  constructor(
    private readonly authRepository: AuthRepository,
    private readonly tokenGenerator: TokenGenerator,
    private readonly sessionTtlMs: number,
    private readonly unlockSessions?: UnlockSessionRepository
  ) {}

  async issueSession(user: AuthUser): Promise<AuthenticatedSession> {
    const generated = this.tokenGenerator.generateToken("eg_sess_");
    const expiresAt = new Date(Date.now() + this.sessionTtlMs);
    await this.authRepository.createSession({
      userId: user.id,
      tokenHash: generated.tokenHash,
      expiresAt
    });
    return { user, sessionToken: generated.plainToken, expiresAt };
  }

  async resolveSessionUser(sessionToken: string | null): Promise<AuthUser> {
    if (!sessionToken) {
      throw new UnauthorizedError();
    }
    const tokenHash = this.tokenGenerator.hashToken(sessionToken);
    const user = await this.authRepository.findSessionUser(tokenHash, new Date());
    if (!user) {
      throw new UnauthorizedError("Sessão expirada ou inválida");
    }
    return user;
  }

  async logoutSession(sessionToken: string | null): Promise<void> {
    if (!sessionToken) {
      return;
    }
    const tokenHash = this.tokenGenerator.hashToken(sessionToken);
    const user = await this.authRepository.findSessionUser(tokenHash, new Date());
    await this.authRepository.deleteSession(tokenHash);
    if (user && this.unlockSessions) {
      await this.unlockSessions.deleteAllForUser(user.id);
    }
  }
}
