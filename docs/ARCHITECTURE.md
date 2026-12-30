# Env Guard — Arquitetura Técnica

## 1. Arquitetura do Monorepo (`pnpm workspaces`)

O Env Guard utiliza um monorepo TypeScript modular em que as primitivas criptográficas, a persistência em banco de dados, a aplicação web e o servidor MCP ficam isolados com dependências unidirecionais claras.

```text
apps/web  ──► packages/db     ──► PostgreSQL 16
          └──► packages/crypto
packages/mcp ─► packages/crypto (apenas parser/diff de .env)
             └─► API HTTP (apps/web /api/mcp/*)
```

| Pacote | Responsabilidade |
| :--- | :--- |
| `@env-guard/crypto` | Biblioteca pura de criptografia e parsing `.env` sem dependência de banco: `Argon2PasswordHasher`, `HkdfAesGcmCipher`, `Sha256TokenGenerator`, `parseEnvContent` e `computeEnvDiff`. |
| `@env-guard/db` | Schema PostgreSQL no Drizzle ORM, pool de conexões, migrations e testes de integração contra PostgreSQL real. |
| `@env-guard/mcp` | Servidor Model Context Protocol standalone via stdio (`@modelcontextprotocol/sdk`) com guarda de path/symlink, backups atômicos `.env.bak` (`0o600`), `diff`, `sync`, `push` e geração de `.env.example`. |
| `@env-guard/web` | Aplicação full-stack Next.js App Router estruturada em Vertical Slices com Composition Root via DI, mapeamento `AppError` e interface `shadcn/ui` Carbono + Amber/Gold. |

---

## 2. Padrão de Backend — Vertical Slice + DIP / DI

Dentro de `apps/web/src`, as capacidades de negócio são organizadas em **Vertical Slices** sob `src/slices/`:

```text
apps/web/src/
├── shared/
│   ├── errors/          # Hierarquia AppError + mapErrorToHttpResponse
│   ├── security/        # Helpers de cookie de sessão/unlock + interface RateLimiter
│   ├── http/            # Parse JSON com Zod + validação estrita de parâmetros UUID
│   └── container/       # Composition Root conectando repositórios e serviços via DI
├── slices/
│   ├── auth/            # Registro, login Argon2id (com hash dummy anti-enumeração) e sessões
│   ├── team/            # Perfis globais e membros RBAC por projeto e ambiente
│   ├── projects/        # CRUD de projetos, ambientes e ciclo de sessão de unlock/lock
│   ├── env-files/       # Gestão de pastas/arquivos, variáveis cifradas, import/export, snapshots/rollback e sync MCP
│   ├── search/          # Busca global por nome de chave (nunca decifra valores)
│   ├── mcp-tokens/      # Emissão, revogação e verificação live (Bearer + RBAC atual) de tokens MCP
│   └── audit/           # Registro imutável e consulta filtrada de audit_logs
└── app/
    └── api/             # Route Handlers finos (validam entrada -> chamam slice -> mapError)
```

### Inversão de Dependência e Garantias de Clean Code
- Cada slice define suas próprias interfaces de repositório (ex.: `ProjectRepository`, `EnvFileRepository`, `EnvVariablesRepository`).
- Os serviços recebem apenas abstrações (`PasswordHasher`, `EnvelopeCipher`, `RateLimiter`, repositórios) via construtor, viabilizando testes unitários rápidos com fakes em memória.
- As implementações concretas Drizzle e de criptografia são instanciadas exclusivamente dentro de `src/shared/container/`.
- Todos os arquivos-fonte respeitam TypeScript estrito (`strict: true`, `noUncheckedIndexedAccess: true`), validação Zod, retornos antecipados (*Bouncer Pattern*), zero comentários em código e teto estrito de 100 linhas por arquivo.

---

## 3. Modelo de Dados (PostgreSQL + Drizzle ORM)

```mermaid
erDiagram
    users ||--o{ sessions : autentica
    users ||--o{ project_members : participa
    users ||--o{ project_unlock_sessions : desbloqueia
    users ||--o{ mcp_tokens : cria
    users ||--o{ audit_logs : executa
    projects ||--o{ project_members : atribui
    projects ||--o{ environments : contem
    projects ||--o{ project_unlock_sessions : protege
    projects ||--o{ mcp_tokens : escopa
    environments ||--o{ env_files : organiza
    env_files ||--o{ env_variables : define
    env_files ||--o{ env_file_versions : versiona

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

## 4. Contrato de Tratamento de Erros (`AppError`)

Toda falha de domínio lança uma subclasse tipada de `AppError`, traduzida de forma centralizada por `mapErrorToHttpResponse`:

| Classe de Erro | Status HTTP | Código | Cenário Típico |
| :--- | :---: | :--- | :--- |
| `ValidationError` | `400` | `VALIDATION_ERROR` | Falha de schema Zod, chave `.env`, UUID ou caminho de pasta inválido |
| `UnauthorizedError` | `401` | `UNAUTHORIZED` | Sessão ausente/expirada, senha incorreta ou token MCP inválido/revogado |
| `ForbiddenError` | `403` | `FORBIDDEN` | Perfil RBAC ou escopo de ambiente insuficiente |
| `NotFoundError` | `404` | `NOT_FOUND` | Projeto, arquivo `.env` ou versão inexistente |
| `ConflictError` | `409` | `CONFLICT` | E-mail, slug de projeto ou caminho de arquivo `.env` duplicado |
| `ProjectLockedError` | `423` | `PROJECT_LOCKED` | Sessão de desbloqueio do projeto ausente ou expirada |
| `RateLimitedError` | `429` | `RATE_LIMITED` | Excesso de tentativas inválidas de login ou desbloqueio |

---

## 5. Superfície de APIs REST e MCP

### Rotas Web (Cookie `HttpOnly` de Sessão)
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`
- `GET/POST /api/projects`, `GET/PATCH/DELETE /api/projects/[slug]`
- `POST /api/projects/[slug]/unlock`, `GET /api/projects/[slug]/unlock`, `POST /api/projects/[slug]/lock`
- `GET/POST /api/projects/[slug]/env-files`
- `GET/PUT/DELETE /api/projects/[slug]/env-files/[fileId]`
- `POST /api/projects/[slug]/env-files/[fileId]/import`, `GET /api/projects/[slug]/env-files/[fileId]/export`
- `GET /api/projects/[slug]/env-files/[fileId]/versions`, `POST /api/projects/[slug]/env-files/[fileId]/rollback`
- `GET /api/search?q=KEY`
- `GET/POST /api/tokens`, `DELETE /api/tokens/[tokenId]`
- `GET /api/audit`
- `GET/PATCH /api/team/users`, `GET/POST/DELETE /api/projects/[slug]/members`

### Rotas MCP (`Authorization: Bearer eg_live_...`)
- `GET /api/mcp/projects`
- `GET /api/mcp/env-files?projectSlug=...&environment=...`
- `GET /api/mcp/sync?projectSlug=...&environment=...&folderPath=...&fileName=...`
- `POST /api/mcp/push`
