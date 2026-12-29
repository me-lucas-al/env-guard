import type { AuditSource } from "@env-guard/db";

export interface AuditEntryInput {
  actorUserId: string | null;
  projectId: string | null;
  source: AuditSource;
  action: string;
  metadata?: Record<string, unknown>;
}

export interface AuditLogView {
  id: string;
  actorName: string | null;
  actorEmail: string | null;
  projectId: string | null;
  projectSlug: string | null;
  source: AuditSource;
  action: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface AuditFilter {
  projectIds?: string[];
  projectSlug?: string;
  actorQuery?: string;
  source?: AuditSource;
  action?: string;
  limit?: number;
}

export interface AuditRepository {
  recordEvent(input: AuditEntryInput): Promise<void>;
  listEvents(filter: AuditFilter): Promise<AuditLogView[]>;
}
