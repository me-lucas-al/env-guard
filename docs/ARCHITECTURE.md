# Env Guard — Technical Architecture

## 1. Monorepo Architecture (`pnpm workspaces`)

Env Guard uses a modular TypeScript monorepo where cryptographic primitives, database persistence, the web application, and the MCP server are cleanly separated with strict unidirectional dependencies.

```text
apps/web  ──► packages/db     ──► PostgreSQL 16
          └──► packages/crypto
packages/mcp ─► packages/crypto (env parser only)
             └─► HTTP API (apps/web /api/mcp/*)
```

| Package | Responsibility |
| :--- | :--- |
| `@env-guard/crypto` | Zero-DB pure cryptographic & `.env` parsing library: `Argon2PasswordHasher`, `HkdfAesGcmCipher`, `Sha256TokenGenerator`, `EnvDocumentParser`. |
| `@env-guard/db` | Drizzle ORM PostgreSQL schema, connection pool, migrations, seed utilities, and real PostgreSQL integration tests. |
| `@env-guard/mcp` | Standalone stdio Model Context Protocol server (`@modelcontextprotocol/sdk`) with workspace path guard, `.env.bak` backups, diff, sync, push, and `.env.example` generation. |
| `@env-guard/web` | Next.js App Router full-stack web app structured by Vertical Slices with DI composition root, `AppError` mapping, and `shadcn/ui` Carbon/Amber UI. |

---

## 2. Backend Pattern — Vertical Slice + DIP / DI

Inside `apps/web/src`, business capabilities are grouped into **Vertical Slices** under `src/slices/`:

```text
apps/web/src/
├── shared/
│   ├── errors/          # AppError hierarchy + mapErrorToHttpResponse
│   ├── security/        # Session/unlock cookie helpers + RateLimiter interface
│   ├── http/            # Request parsing & Zod validation helpers
│   └── container/       # Composition Root wiring repositories -> services
├── slices/
│   ├── auth/            # User registration, Argon2id login, session verification
│   ├── team/            # Global roles & per-project/environment RBAC membership
│   ├── projects/        # Project CRUD, environments, unlock/lock session lifecycle
│   ├── env-files/       # Folder/file management, encrypted variables, import/export, snapshots/rollback
│   ├── search/          # Global key-name search (never decrypts values)
│   ├── mcp-tokens/      # Scoped token issuance, revocation & Bearer verification
│   └── audit/           # Immutable audit log recording and filtered querying
└── app/
    └── api/             # Thin Next.js Route Handlers (validate -> call slice -> mapError)
```

### Dependency Inversion & Clean Code Guarantees
- Every slice defines its own repository interface (e.g., `ProjectRepository`, `EnvFileRepository`).
- Services receive only interfaces (`PasswordHasher`, `EnvelopeCipher`, `RateLimiter`, repositories) through their constructor, enabling fast unit testing with in-memory fakes.
- Concrete Drizzle repositories and crypto implementations are assembled exclusively inside `src/shared/container/`.
- All source files respect strict TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`), Zod input validation, early returns (Bouncer Pattern), zero comments, and a strict 100-line ceiling per file.

---

## 3. Database Schema (PostgreSQL + Drizzle ORM)

```mermaid
erDiagram
    users ||--o{ sessions : authenticates
    users ||--o{ project_members : joins
    users ||--o{ project_unlock_sessions : unlocks
    users ||--o{ mcp_tokens : creates
    users ||--o{ audit_logs : triggers
    projects ||--o{ project_members : assigns
    projects ||--o{ environments : contains
    projects ||--o{ project_unlock_sessions : protects
    projects ||--o{ mcp_tokens : scopes
    environments ||--o{ env_files : stores
    env_files ||--o{ env_variables : defines
    env_files ||--o{ env_file_versions : versions

    users {
        uuid id PK
        text name
        text email UK
        text password_hash
        text global_role
        timestamp created_at
    }
    sessions {
        uuid id PK
        uuid user_id FK
        text token_hash UK
        timestamp expires_at
        timestamp created_at
    }
    projects {
        uuid id PK
        text name
        text slug UK
        text description
        uuid owner_id FK
        timestamp created_at
    }
    project_members {
        uuid id PK
        uuid project_id FK
        uuid user_id FK
        text role
        jsonb allowed_environments
        timestamp created_at
    }
    environments {
        uuid id PK
        uuid project_id FK
        text type
        timestamp created_at
    }
    env_files {
        uuid id PK
        uuid environment_id FK
        text folder_path
        text file_name
        int current_version
        timestamp updated_at
    }
    env_variables {
        uuid id PK
        uuid env_file_id FK
        text key
        text encrypted_value
        text iv
        text auth_tag
        text description
        timestamp updated_at
    }
    env_file_versions {
        uuid id PK
        uuid env_file_id FK
        int version_number
        text encrypted_snapshot
        text iv
        text auth_tag
        uuid created_by FK
        timestamp created_at
    }
    project_unlock_sessions {
        uuid id PK
        uuid user_id FK
        uuid project_id FK
        text token_hash UK
        timestamp expires_at
        timestamp created_at
    }
    mcp_tokens {
        uuid id PK
        uuid user_id FK
        uuid project_id FK
        text name
        text token_prefix
        text token_hash UK
        jsonb allowed_environments
        jsonb scopes
        timestamp last_used_at
        timestamp revoked_at
        timestamp created_at
    }
    audit_logs {
        uuid id PK
        uuid actor_user_id FK
        uuid project_id FK
        text source
        text action
        jsonb metadata
        timestamp created_at
    }
```

---

## 4. Error Handling Contract (`AppError`)

Every domain failure throws a typed subclass of `AppError`, translated centrally by `mapErrorToHttpResponse`:

| Error Class | HTTP Status | Code | Typical Trigger |
| :--- | :--- | :--- | :--- |
| `ValidationError` | `400` | `VALIDATION_ERROR` | Zod schema failure, invalid `.env` key or folder path |
| `UnauthorizedError` | `401` | `UNAUTHORIZED` | Missing/expired session, wrong password, invalid/revoked MCP token |
| `ForbiddenError` | `403` | `FORBIDDEN` | Insufficient RBAC role or environment scope |
| `NotFoundError` | `404` | `NOT_FOUND` | Unknown project, `.env` file, or version |
| `ConflictError` | `409` | `CONFLICT` | Duplicate email, project slug, or `.env` file path |
| `ProjectLockedError` | `423` | `PROJECT_LOCKED` | Project unlock session missing or expired |
| `RateLimitedError` | `429` | `RATE_LIMITED` | Too many failed login or unlock attempts |

---

## 5. REST & MCP API Surface

### Web API Routes (Session Cookie)
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET/POST /api/projects`, `GET/PATCH/DELETE /api/projects/[slug]`
- `POST /api/projects/[slug]/unlock`, `POST /api/projects/[slug]/lock`, `GET /api/projects/[slug]/unlock-status`
- `GET/POST /api/projects/[slug]/env-files`
- `GET/PUT/DELETE /api/projects/[slug]/env-files/[fileId]`
- `POST /api/projects/[slug]/env-files/[fileId]/import`, `GET /api/projects/[slug]/env-files/[fileId]/export`
- `GET /api/projects/[slug]/env-files/[fileId]/versions`, `POST /api/projects/[slug]/env-files/[fileId]/rollback`
- `GET /api/search?q=KEY`
- `GET/POST /api/tokens`, `DELETE /api/tokens/[tokenId]`
- `GET /api/audit`
- `GET /api/team/users`, `GET/POST/DELETE /api/projects/[slug]/members`

### MCP API Routes (`Authorization: Bearer eg_live_...`)
- `GET /api/mcp/projects`
- `GET /api/mcp/env-files?projectSlug=...&environment=...`
- `GET /api/mcp/sync?projectSlug=...&environment=...&folderPath=...&fileName=...`
- `POST /api/mcp/push`
