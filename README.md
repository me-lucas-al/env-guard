# Env Guard

[![CI](https://github.com/me-lucas-al/env-guard/actions/workflows/ci.yml/badge.svg)](./.github/workflows/ci.yml)
[![Licença: MIT](https://img.shields.io/badge/License-MIT-amber.svg)](./LICENSE)

O **Env Guard** é um cofre web moderno e auto-hospedável para arquivos `.env` e segredos (secrets), projetado para times de engenharia e fluxos assistidos por IA. Organize variáveis por **Projeto**, **Ambiente** (`development`, `staging`, `production`) e **Pasta / Caminho exato do arquivo** (`apps/web/.env.local`, `apps/api/.env`, `.env`), proteja cada projeto com **desbloqueio obrigatório por senha (Argon2id)**, criptografe os segredos em repouso no **PostgreSQL** com **Envelope Encryption (HKDF-SHA256 + AES-256-GCM)** e mantenha os arquivos `.env` locais sincronizados automaticamente por meio de um servidor **Model Context Protocol (MCP)** com escopo restrito.

---

## Principais Funcionalidades

- **Organização por Projeto, Ambiente e Pasta:** Modela monorepos reais com múltiplos arquivos `.env` por projeto e ambiente (`apps/web/.env.local`, `apps/api/.env`, `services/worker/.env`).
- **Acesso a Projetos Protegido por Senha (Argon2id):** Abrir qualquer projeto exige reconfirmar a senha da conta (validada com Argon2id), gerando uma sessão de desbloqueio revogável de 10 minutos no PostgreSQL com botão imediato `Lock now`.
- **Envelope Encryption em Repouso:** `ENV_GUARD_MASTER_KEY` deriva uma subchave exclusiva por projeto via `HKDF-SHA256`, e cada valor de secret e snapshot de versão é cifrado individualmente com `AES-256-GCM` (IV aleatório de 96 bits + auth tag de 128 bits).
- **Controle de Acesso por Perfis (RBAC):** Três perfis (`ADMIN`, `DEVELOPER`, `VIEWER`) com permissões granulares por projeto e por ambiente (`development`, `staging`, `production`).
- **Editor Estruturado (Tabela) & Raw `.env`:** Valores mascarados por padrão, revelação com auto-ocultação após 15 segundos, cópia em 1 clique, importação por colagem/upload de `.env` e gerador de `.env.example`.
- **Histórico de Versões & Rollback em 1 Clique:** Snapshot cifrado em toda alteração, com visualização de diff por chaves e restauração imediata.
- **Busca Global por Chave (`Ctrl/Cmd + K`):** Localize em qual projeto, ambiente e pasta uma chave está definida sem decifrar ou expor seus valores.
- **Servidor MCP com Escopo Restrito:** Execute `diff`, `sync` (com backup automático `.env.bak` em modo `0o600` e proteção contra path traversal e symlinks), `push` e geração de `.env.example` direto de agentes de IA (Antigravity, Cursor, Claude Desktop) usando tokens com hash SHA-256 (`eg_live_...`).
- **Trilha de Auditoria Completa:** Todas as ações via Web e MCP (desbloqueio, visualização, edição, rollback, sync, push) são registradas com ator, origem, projeto e data/hora.
- **Design System Dark-First Carbono & Amber/Gold:** Construído com `shadcn/ui`, Tailwind CSS, `Plus Jakarta Sans` e `JetBrains Mono`, com alternância fluida Dark/Light.

---

## Visão Geral da Arquitetura

```mermaid
flowchart LR
    User["Desenvolvedor (Navegador)"] -->|Cookie HttpOnly de Sessão e Unlock| Web["apps/web (Next.js App Router)"]
    Agent["Agente IA (Cursor / Claude / Antigravity)"] -->|stdio MCP| MCP["packages/mcp (Servidor MCP)"]
    MCP -->|Bearer eg_live_... + Escopo| Web
    Web --> Crypto["packages/crypto (Argon2id + HKDF/AES-256-GCM)"]
    Web --> DB["packages/db (Drizzle ORM)"]
    DB --> PG[("PostgreSQL 16")]
    MCP -->|Backup .env.bak + Guarda de Symlink| LocalEnv[".env na pasta exata do projeto"]
```

### Estrutura do Monorepo

```text
env-guard/
├── apps/
│   └── web/            # Next.js App Router + arquitetura Vertical Slice + shadcn/ui
├── packages/
│   ├── crypto/         # Argon2id, HKDF-SHA256 + AES-256-GCM, tokens SHA-256, parser .env
│   ├── db/             # Schema Drizzle ORM, cliente PostgreSQL, migrations e testes de integração
│   └── mcp/            # Servidor MCP TypeScript (stdio) com sync seguro, diff, push e .env.bak
├── docs/
│   ├── PRODUCT_SPEC.md # Design System, Requisitos Funcionais/Não Funcionais e User Stories BDD
│   ├── ARCHITECTURE.md # Arquitetura Vertical Slice, ERD, Envelope Encryption e contratos API/MCP
│   └── SECURITY.md     # Modelo de ameaças, parâmetros criptográficos, matriz RBAC e ciclo de unlock
└── docker-compose.yml  # PostgreSQL 16 + Env Guard Web prontos para rodar em 1 comando
```

---

## Início Rápido (Quick Start)

### Pré-requisitos

- Node.js `20+` (testado em `22.x` e `24.x`)
- `pnpm` `12+`
- Docker e Docker Compose (para PostgreSQL 16)

### 1. Configuração das Variáveis de Ambiente

```bash
cp .env.example .env
```

Gere uma `ENV_GUARD_MASTER_KEY` de 32 bytes em hexadecimal e defina `POSTGRES_PASSWORD` (ambas obrigatórias no Docker Compose e em produção):

```bash
openssl rand -hex 32
```

(Ou com Node.js: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.)

- **`ALLOW_REGISTRATION`** (padrão `false`): o primeiro cadastro sempre cria o administrador inicial (`ADMIN`) de forma atômica. Depois do primeiro usuário, novos registros públicos ficam bloqueados por padrão; defina `ALLOW_REGISTRATION=true` apenas se quiser liberar auto-cadastro aberto.
- **`TRUST_PROXY`** (padrão `false`) e **`TRUSTED_PROXY_HOPS`** (padrão `1`): **ative `TRUST_PROXY=true` apenas quando a aplicação estiver atrás de um proxy reverso confiável** (Nginx, Traefik, Cloudflare, ALB) que sobrescreve/anexa `X-Forwarded-For`. Em acesso direto sem proxy confiável, mantenha `TRUST_PROXY=false` para impedir falsificação de IP nos limitadores de taxa.
- **`WEB_PORT`** (padrão `3000`): porta local usada pelo `docker-compose.yml`, vinculada exclusivamente a `127.0.0.1` (`127.0.0.1:${WEB_PORT:-3000}:3000`) para evitar exposição acidental na rede local e permitir trocar a porta em caso de conflito. Para exposição externa, publique a aplicação atrás de um proxy reverso com TLS e configure `TRUST_PROXY=true`.

### 2. Subir PostgreSQL e Aplicar as Migrations

```bash
pnpm install
docker compose up -d postgres
pnpm db:migrate
```

> Use sempre `pnpm db:migrate` em produção e em atualizações. O comando `pnpm db:push` (sem `--force`) destina-se **apenas a prototipagem local em desenvolvimento**.

### 3. Rodar Localmente

```bash
pnpm --filter @env-guard/web dev
```

Abra `http://localhost:3000`, crie sua primeira conta (o primeiro usuário recebe o perfil `ADMIN` automaticamente), crie um projeto e desbloqueie-o com sua senha.

### 4. Subir Tudo com Docker Compose

```bash
docker compose up --build
```

---

## Atualização / Migração de Segurança

Se você já possui uma instalação anterior do **Env Guard** com secrets gravados no PostgreSQL antes da introdução dos prefixos de contexto AAD (`var:` / `snap:`) e da expiração obrigatória em `mcp_tokens`:

1. **Faça backup completo do banco antes de atualizar:**

```bash
pg_dump "$DATABASE_URL" > env-guard-backup-$(date +%Y%m%d).sql
```

2. **Registre o baseline inicial (apenas para instalações antigas criadas com `db:push`), aplique as migrations versionadas e execute a migração transacional de AAD antes de subir a nova versão:**

```bash
pnpm db:baseline
pnpm db:migrate
pnpm --filter @env-guard/web db:migrate-aad
```

> `pnpm db:baseline` (transacional e idempotente) registra a migration `0000_initial_schema` em `drizzle.__drizzle_migrations` quando detecta um schema legado criado por `db:push`, evitando erro de tabela já existente. Em seguida, `0001_mcp_tokens_expires_at.sql` adiciona `mcp_tokens.expires_at` como anulável, preenche tokens antigos com validade de **30 dias** (`now() + interval '30 days'`) preservando-os sem truncar a tabela e só então aplica `NOT NULL`. Por fim, `db:migrate-aad` re-cifra secrets legados em uma única transação PostgreSQL e é **idempotente** (registros já em `var:`/`snap:` são ignorados). Sem esta etapa, secrets gravados no formato AAD legado não poderão ser decifrados pela versão nova.

---

## Configuração do Servidor MCP (Sync Automático de `.env`)

1. No Env Guard Web, acesse **MCP Tokens** (`/tokens`) e crie um token com escopo restrito (por exemplo, apenas `development`).
2. Compile o pacote MCP:

```bash
pnpm --filter @env-guard/mcp build
```

3. Registre o servidor MCP no seu cliente de IA (Cursor, Claude Desktop ou Antigravity):

```json
{
  "mcpServers": {
    "env-guard": {
      "command": "node",
      "args": ["/caminho/absoluto/para/env-guard/packages/mcp/dist/index.js"],
      "env": {
        "ENV_GUARD_API_URL": "http://localhost:3000",
        "ENV_GUARD_TOKEN": "eg_live_seu_token_com_escopo_aqui",
        "ENV_GUARD_WORKSPACE_ROOT": "/caminho/absoluto/para/seu/projeto"
      }
    }
  }
}
```

### Ferramentas MCP Disponíveis

| Tool | Descrição |
| :--- | :--- |
| `list_projects` | Lista os projetos acessíveis pelo token MCP. |
| `list_env_files` | Lista os ambientes e caminhos de pastas `.env` configurados no projeto. |
| `diff_env_file` | Compara as chaves do `.env` local com o Env Guard (faltantes, extras e alteradas) sem expor valores secretos. |
| `sync_env_file` | Baixa o `.env` mais recente do Env Guard, cria backup atômico `.env.bak` (`0o600`) se já existir e grava na pasta exata configurada (com proteção contra path traversal e symlinks). |
| `push_env_changes` | Envia variáveis locais novas ou alteradas para o Env Guard (exige escopo `write` + RBAC ativo), gerando nova versão e registro de auditoria. |
| `generate_env_example` | Grava um arquivo `.env.example` na pasta alvo contendo apenas as chaves e descrições opcionais. |

---

## Scripts e Portões de Qualidade

```bash
pnpm lint               # ESLint em todos os pacotes
pnpm format:check       # Verificação de formatação Prettier
pnpm build              # Build de produção de todos os pacotes e da aplicação web
pnpm typecheck          # Verificação estrita de TypeScript (incluindo testes)
pnpm test:unit          # Testes unitários Vitest (crypto, MCP e vertical slices web)
pnpm test:integration   # Testes de integração PostgreSQL (requer Postgres via Docker)
```

---

## Documentação

- [Especificação de Produto (Design System, Requisitos e User Stories BDD)](./docs/PRODUCT_SPEC.md)
- [Arquitetura Técnica e Modelo de Dados](./docs/ARCHITECTURE.md)
- [Modelo de Segurança e Criptografia](./docs/SECURITY.md)

---

## Licença

Distribuído sob a [Licença MIT](./LICENSE).
