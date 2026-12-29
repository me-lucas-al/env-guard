# Env Guard

[![CI](https://github.com/env-guard/env-guard/actions/workflows/ci.yml/badge.svg)](./.github/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-amber.svg)](./LICENSE)

**Env Guard** is a modern, self-hostable encrypted `.env` and secrets vault built for engineering teams and AI-assisted workflows. Organize secrets by **Project**, **Environment** (`development`, `staging`, `production`), and exact **Folder / File Path** (`apps/web/.env.local`, `apps/api/.env`, `.env`), protect every project behind an **Argon2id password unlock gate**, encrypt secrets at rest in **PostgreSQL** with **HKDF-SHA256 + AES-256-GCM Envelope Encryption**, and keep local `.env` files automatically synchronized through a scoped **Model Context Protocol (MCP) server**.

---

## Key Features

- **Project, Environment & Folder Organization:** Model real monorepos with multiple `.env` files per project and environment (`apps/web/.env.local`, `apps/api/.env`, `services/worker/.env`).
- **Password-Gated Project Access (Argon2id):** Opening a project requires re-entering your account password (verified with Argon2id), issuing a revocable 10-minute unlock session stored in PostgreSQL with an instant `Lock now` control.
- **Envelope Encryption at Rest:** `ENV_GUARD_MASTER_KEY` derives a dedicated per-project subkey via `HKDF-SHA256`, and every secret value and version snapshot is encrypted individually with `AES-256-GCM` (random 96-bit IV + 128-bit auth tag).
- **Role-Based Access Control (RBAC):** Three roles (`ADMIN`, `DEVELOPER`, `VIEWER`) with granular per-project and per-environment permissions (`development`, `staging`, `production`).
- **Structured Table & Raw `.env` Editor:** Masked values by default, 15-second auto-hide reveal, one-click copy, drag/paste `.env` import, and `.env.example` generator.
- **Version History & One-Click Rollback:** Encrypted snapshot on every update with key-level diff view and instant rollback.
- **Global Key Search (`Ctrl/Cmd + K`):** Find which project, environment, and folder defines a key without decrypting or exposing values.
- **Scoped MCP Sync Server:** Automatically `diff`, `sync` (with automatic `.env.bak` backup and path-traversal guard), `push`, and generate `.env.example` from AI coding agents (Antigravity, Cursor, Claude Desktop) using SHA-256 hashed scoped tokens (`eg_live_...`).
- **Complete Audit Trail:** Every web and MCP action (unlock, reveal, edit, rollback, sync, push) is recorded with actor, source, project, and timestamp.
- **Dark-First Carbon & Amber/Gold Design System:** Built with `shadcn/ui`, Tailwind CSS, `Plus Jakarta Sans`, and `JetBrains Mono`, with full Dark/Light mode support.

---

## Architecture Overview

```mermaid
flowchart LR
    User["Developer (Browser)"] -->|HttpOnly Session + Unlock Cookie| Web["apps/web (Next.js App Router)"]
    Agent["AI Agent (Cursor / Claude / Antigravity)"] -->|stdio MCP| MCP["packages/mcp (MCP Server)"]
    MCP -->|Bearer eg_live_... + Scope| Web
    Web --> Crypto["packages/crypto (Argon2id + HKDF/AES-256-GCM)"]
    Web --> DB["packages/db (Drizzle ORM)"]
    DB --> PG[("PostgreSQL 16")]
    MCP -->|Backup .env.bak + Path Guard| LocalEnv[".env in exact project folder"]
```

### Monorepo Structure

```text
env-guard/
├── apps/
│   └── web/            # Next.js App Router + Vertical Slice architecture + shadcn/ui
├── packages/
│   ├── crypto/         # Argon2id, HKDF-SHA256 + AES-256-GCM, SHA-256 tokens, .env parser
│   ├── db/             # Drizzle ORM schema, PostgreSQL client, migrations & integration tests
│   └── mcp/            # TypeScript MCP server (stdio) with safe sync, diff, push & .env.bak
├── docs/
│   ├── PRODUCT_SPEC.md # Design System, Functional/Non-Functional Requirements & BDD User Stories
│   ├── ARCHITECTURE.md # Vertical Slice design, ERD, Envelope Encryption & API/MCP contracts
│   └── SECURITY.md     # Threat model, cryptographic parameters, RBAC matrix & unlock lifecycle
└── docker-compose.yml  # PostgreSQL 16 + Env Guard Web ready in one command
```

---

## Quick Start

### Prerequisites

- Node.js `20+` (tested on `24.x`)
- `pnpm` `9+`
- Docker & Docker Compose (for PostgreSQL 16)

### 1. Environment Setup

```bash
cp .env.example .env
```

Generate a 32-byte hex `ENV_GUARD_MASTER_KEY` (required by Docker Compose and production):

```bash
openssl rand -hex 32
```

(Or with Node.js: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.)

### 2. Start PostgreSQL & Push Schema

```bash
pnpm install
docker compose up -d postgres
pnpm --filter @env-guard/db db:push
```

### 3. Run Locally

```bash
pnpm --filter @env-guard/web dev
```

Open `http://localhost:3000`, register your first account (the first user receives the `ADMIN` role automatically), create a project, and unlock it with your password.

### 4. Run Everything with Docker Compose

```bash
docker compose up --build
```

---

## MCP Server Setup (Automatic `.env` Sync)

1. In Env Guard Web, navigate to **MCP Tokens** (`/tokens`) and create a scoped token (e.g., restricted to `development` only).
2. Build the MCP package:

```bash
pnpm --filter @env-guard/mcp build
```

3. Register the MCP server in your AI client (Cursor, Claude Desktop, or Antigravity):

```json
{
  "mcpServers": {
    "env-guard": {
      "command": "node",
      "args": ["/absolute/path/to/env-guard/packages/mcp/dist/index.js"],
      "env": {
        "ENV_GUARD_API_URL": "http://localhost:3000",
        "ENV_GUARD_TOKEN": "eg_live_your_scoped_token_here",
        "ENV_GUARD_WORKSPACE_ROOT": "/absolute/path/to/your/project"
      }
    }
  }
}
```

### Available MCP Tools

| Tool | Description |
| :--- | :--- |
| `list_projects` | Lists projects accessible to the scoped MCP token. |
| `list_env_files` | Lists environments and `.env` folder paths configured in a project. |
| `diff_env_file` | Compares local `.env` keys against Env Guard (added, removed, changed) without leaking secret values by default. |
| `sync_env_file` | Pulls the latest `.env` from Env Guard, creates a `.env.bak` backup if the file exists, and writes to the exact configured folder path (protected against path traversal). |
| `push_env_changes` | Pushes new or updated local `.env` variables to Env Guard (requires `write` scope), creating a new version snapshot and audit log entry. |
| `generate_env_example` | Writes a `.env.example` containing only keys and optional descriptions to the target folder. |

---

## Scripts & Quality Gates

```bash
pnpm lint               # ESLint across all packages
pnpm format:check       # Prettier verification
pnpm typecheck          # Strict TypeScript check (including tests)
pnpm test:unit          # Vitest unit tests (crypto, MCP, web vertical slices)
pnpm test:integration   # PostgreSQL integration tests (requires Docker postgres)
pnpm build              # Production build of all packages and web app
```

---

## Documentation

- [Product Specification (Design System, Requirements & BDD User Stories)](./docs/PRODUCT_SPEC.md)
- [Technical Architecture & Data Model](./docs/ARCHITECTURE.md)
- [Security Model & Cryptography](./docs/SECURITY.md)

---

## License

Released under the [MIT License](./LICENSE).
