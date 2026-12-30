import type { PasswordHasher } from "@env-guard/crypto";
import type {
  AuditEntryInput,
  AuditLogView,
  AuditRepository
} from "@/slices/audit/audit.repository";
export { InMemoryAuthRepository } from "./auth-test-fakes";

export class FakePasswordHasher implements PasswordHasher {
  public verifyCallCount = 0;

  async hashPassword(plainPassword: string): Promise<string> {
    return `hash:${plainPassword}`;
  }

  async verifyPassword(plainPassword: string, storedHash: string): Promise<boolean> {
    this.verifyCallCount += 1;
    return storedHash === `hash:${plainPassword}`;
  }
}

export class FakeAuditRepository implements AuditRepository {
  public readonly events: AuditEntryInput[] = [];

  async recordEvent(input: AuditEntryInput): Promise<void> {
    this.events.push(input);
  }

  async listEvents(): Promise<AuditLogView[]> {
    return [];
  }
}
