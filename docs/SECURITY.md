# Env Guard — Security Model & Cryptography

## 1. Password Hashing (Argon2id)

All user passwords are hashed using **Argon2id** (`argon2` native binding) following OWASP Password Storage recommendations:

| Parameter | Value | Purpose |
| :--- | :--- | :--- |
| Variant | `argon2id` | Hybrid resistance against GPU/ASIC and side-channel attacks |
| `memoryCost` | `65536` (64 MiB) | Memory-hard defense against parallel cracking |
| `timeCost` | `3` iterations | Balanced verification latency (~150-300 ms) |
| `parallelism` | `4` lanes | Standard multi-lane Argon2id mixing |
| Salt | Automatic 16-byte CSPRNG per hash | Prevents rainbow tables and identical hash correlation |

No plaintext password is ever logged, cached, or stored in session cookies.

---

## 2. Envelope Encryption at Rest (HKDF-SHA256 + AES-256-GCM)

Secret values and historical snapshots are never stored in plaintext in PostgreSQL.

1. **Master Key:** Loaded from `ENV_GUARD_MASTER_KEY` (32-byte / 64-hex-character secret managed outside the database).
2. **Per-Project Subkey Derivation:** For every project `projectId`, a unique 256-bit AES key is derived deterministically using **HKDF-SHA256**:
   - `ikm`: `ENV_GUARD_MASTER_KEY`
   - `salt`: static domain separator `env-guard-hkdf-v1`
   - `info`: `env-guard:project:<projectId>`
   - `length`: `32` bytes
3. **Per-Secret Authenticated Encryption:** Every individual secret value and version snapshot is encrypted using **AES-256-GCM** with:
   - A fresh 96-bit (12-byte) random IV from `crypto.randomBytes(12)`
   - Additional Authenticated Data (`AAD`) bound to `<projectId>:<envFileId>:<key>` (prevents ciphertext swapping between keys or projects)
   - A 128-bit authentication tag (`authTag`) stored alongside `iv` and `encryptedValue`

If any bit of the ciphertext, IV, authTag, key name, or project ID is altered, decryption fails immediately with an authentication error.

---

## 3. Project Unlock Gate Lifecycle

Opening a project to view, copy, export, import, edit, or rollback secrets requires passing the **Project Unlock Gate**:

1. User submits their account password to `POST /api/projects/:slug/unlock`.
2. Rate limiter checks failed attempts (max 5 failures per 5-minute window per user/project).
3. Password is verified with **Argon2id** against `users.password_hash`.
4. Server generates a 256-bit random unlock token, stores its **SHA-256** hash in `project_unlock_sessions` with `expiresAt = now + 10 minutes`, and sets an `HttpOnly`, `SameSite=Lax`, `Secure` (enabled in production/HTTPS) cookie (`eg_unlock_<projectId>`). Session cookies (`eg_session`) use the same `HttpOnly`, `SameSite=Lax`, `Secure` attributes.
5. Every secret endpoint validates that the cookie hash exists in `project_unlock_sessions` and has not expired; otherwise returns `HTTP 423 ProjectLockedError`.
6. Clicking `Lock now` deletes the database record and clears the cookie immediately.

---

## 4. RBAC Permission Matrix

| Capability | ADMIN | DEVELOPER | VIEWER |
| :--- | :---: | :---: | :---: |
| Manage users & global roles | Yes | No | No |
| Create / delete projects | Yes | Create own | No |
| Manage project members & environment scopes | Yes | No | No |
| Unlock & read `.env` in allowed environments | Yes | Yes | Yes |
| Edit, import & rollback `.env` in allowed environments | Yes | Yes | No |
| Create read-only MCP token (allowed environments) | Yes | Yes | Yes |
| Create read+write MCP token (allowed environments) | Yes | Yes | No |
| View full audit log across all projects | Yes | Assigned projects only | Assigned projects only |

Environment restrictions (`allowedEnvironments`: e.g., `["development", "staging"]`) are enforced server-side on both Web and MCP endpoints.

---

## 5. MCP Token & Local Filesystem Security

- **Token Format:** `eg_live_<64 hex chars>` (256 bits of CSPRNG entropy).
- **Storage:** Only `tokenPrefix` (first 14 chars) and `SHA-256(token)` are persisted. Verification uses constant-time comparison.
- **Scoping:** Every token is locked to a single `projectId`, explicit `allowedEnvironments`, and explicit `scopes` (`read`, `write`).
- **Path Traversal Protection (`path-guard`):** Before reading or writing any `.env` file locally, `packages/mcp` resolves the target path against `ENV_GUARD_WORKSPACE_ROOT`, rejects absolute paths, rejects `..` escapes, and verifies the resolved real path remains strictly inside the workspace root.
- **Safe Backups:** Before overwriting an existing local `.env`, `sync_env_file` writes `<file>.bak` atomically so local overrides are never lost silently.

---

## 6. UI Privacy & Operational Hardening

- Secret values render masked (`••••••••••••`) by default and automatically re-mask 15 seconds after being revealed.
- Global search (`GET /api/search`) queries only plaintext key names (`env_variables.key`) filtered by user permissions and never invokes decryption.
- Error responses use structured `AppError` payloads and never echo secrets, password hashes, or master keys.
