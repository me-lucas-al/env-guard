# Env Guard — Modelo de Segurança e Criptografia

## 1. Hashing de Senhas (Argon2id)

Todas as senhas de usuário são armazenadas com hash **Argon2id** (binding nativo `argon2`) seguindo as recomendações da OWASP:

| Parâmetro | Valor | Finalidade |
| :--- | :--- | :--- |
| Variante | `argon2id` | Resistência híbrida contra ataques por GPU/ASIC e canais laterais |
| `memoryCost` | `65536` (64 MiB) | Defesa *memory-hard* contra quebra paralela |
| `timeCost` | `3` iterações | Latência equilibrada de verificação (~150–300 ms) |
| `parallelism` | `4` lanes | Mistura multi-lane padrão do Argon2id |
| Salt | 16 bytes CSPRNG automáticos por hash | Impede rainbow tables e correlação de hashes iguais |

Nenhuma senha em texto claro é registrada em log, mantida em cache ou salva em cookies. No login, quando um e-mail não existe, o servidor ainda executa a verificação Argon2id contra um hash dummy pré-computado para evitar enumeração de contas por tempo de resposta.

---

## 2. Envelope Encryption em Repouso (HKDF-SHA256 + AES-256-GCM)

Valores de secrets e snapshots históricos nunca são gravados em texto claro no PostgreSQL.

1. **Chave Mestra (`ENV_GUARD_MASTER_KEY`):** Carregada obrigatoriamente por variável de ambiente (64 caracteres hexadecimais / 32 bytes), mantida fora do banco de dados e sem fallback padrão.
2. **Derivação de Subchave por Projeto:** Para cada `projectId`, uma chave AES de 256 bits exclusiva é derivada via **HKDF-SHA256**:
   - `ikm`: `ENV_GUARD_MASTER_KEY`
   - `salt`: separador de domínio `env-guard-hkdf-v1`
   - `info`: `env-guard:project:<projectId>`
   - `length`: `32` bytes (zerada em memória em bloco `finally` imediatamente após uso)
3. **Cifragem Autenticada por Secret:** Cada valor de variável e cada snapshot de versão é cifrado com **AES-256-GCM** (`authTagLength: 16`):
   - IV aleatório de 96 bits (12 bytes) gerado com `crypto.randomBytes(12)`
   - *Additional Authenticated Data* (`AAD`) vinculado estritamente a `<projectId>:var:<fileId>:<key>` para variáveis e `<projectId>:snap:<fileId>:v<version>` para snapshots (impede troca de ciphertext entre variáveis, snapshots, chaves ou projetos sem risco de colisão)
   - Tag de autenticação obrigatória de 128 bits (`authTag`, 16 bytes validados explicitamente na decifragem para bloquear ataques de tag truncada)

Qualquer adulteração no ciphertext, IV, tag de autenticação, nome da chave ou ID do projeto faz a decifragem falhar imediatamente.

---

## 3. Ciclo de Vida do Unlock Gate por Projeto

Abrir um projeto para visualizar, copiar, exportar, importar, editar ou fazer rollback de secrets exige passar pelo **Project Unlock Gate**:

1. O usuário envia a senha da conta para `POST /api/projects/:slug/unlock`.
2. O *rate limiter* verifica tentativas inválidas (máximo de 5 falhas em janela de 5 minutos por usuário/projeto).
3. A senha é verificada via **Argon2id** contra `users.password_hash`.
4. O servidor gera um token aleatório de 256 bits, armazena seu hash **SHA-256** em `project_unlock_sessions` com `expiresAt = now + 10 minutos` e envia um cookie `HttpOnly`, `SameSite=Lax`, `Secure` (habilitado em produção/HTTPS) chamado `eg_unlock_<projectId>`. Os cookies de sessão (`eg_session`) utilizam os mesmos atributos `HttpOnly`, `SameSite=Lax`, `Secure`.
5. Todo endpoint de secrets valida primeiro o RBAC (`403 Forbidden`) e em seguida se o hash do cookie existe e está vigente em `project_unlock_sessions` (caso contrário retorna `HTTP 423 ProjectLockedError`).
6. Clicar em `Lock now` (ou efetuar logout) revoga imediatamente os registros no PostgreSQL e limpa o cookie.

---

## 4. Matriz de Permissões RBAC

| Capacidade | ADMIN | DEVELOPER | VIEWER |
| :--- | :---: | :---: | :---: |
| Gerenciar usuários e perfis globais | Sim | Não | Não |
| Criar / excluir projetos | Sim | Criar próprios | Não |
| Gerenciar membros e escopos de ambiente | Sim | Não | Não |
| Desbloquear e ler `.env` nos ambientes permitidos | Sim | Sim | Sim |
| Editar, importar e fazer rollback nos ambientes permitidos | Sim | Sim | Não |
| Criar token MCP somente leitura (ambientes permitidos) | Sim | Sim | Sim |
| Criar token MCP leitura + escrita (ambientes permitidos) | Sim | Sim | Não |
| Consultar auditoria completa de todos os projetos | Sim | Apenas projetos atribuídos | Apenas projetos atribuídos |

Restrições por ambiente (`allowedEnvironments`, ex.: `["development", "staging"]`) são aplicadas no servidor em todas as rotas Web e MCP.

---

## 5. Segurança de Tokens MCP e Sistema de Arquivos Local

- **Formato do Token:** `eg_live_<64 hex chars>` (256 bits de entropia CSPRNG).
- **Armazenamento:** Apenas `tokenPrefix` (primeiros 14 caracteres) e `SHA-256(token)` são persistidos. A verificação usa comparação em tempo constante (`crypto.timingSafeEqual`) com validação estrita de 64 caracteres hexadecimais.
- **Revalidação Live de RBAC:** Em cada uso do token MCP, o servidor recalcula a interseção entre o escopo do token e o perfil/ambientes atuais do dono do token no projeto. Se o usuário for rebaixado para `VIEWER` ou perder acesso a `production`, o token tem a permissão reduzida imediatamente (`HTTP 403`).
- **Proteção contra Path Traversal e Symlinks (`path-guard`):** Antes de ler ou gravar qualquer arquivo `.env` local, `@env-guard/mcp` resolve o caminho contra `ENV_GUARD_WORKSPACE_ROOT`, rejeita caminhos absolutos, segmentos `..` e arquivos não-`.env`, valida via `fs.realpath` que o ancestral real permanece estritamente dentro do workspace e rejeita alvos symlinks via `lstat`.
- **Backups Atômicos e Permissões `0o600`:** Antes de sobrescrever um `.env` existente, `sync_env_file` grava `<file>.bak` e o novo `.env` atomicamente (via arquivo temporário criado com `flag: "wx"`, `mode: 0o600`, `chmod(0o600)` e `rename`, com remoção do temporário em caso de erro).

---

## 6. Privacidade na Interface e Hardening Operacional

- Os valores dos secrets aparecem mascarados (`••••••••••••`) por padrão e voltam automaticamente ao estado oculto 15 segundos após revelação.
- A busca global (`GET /api/search`) filtra `(projectId, allowedEnvironments)` diretamente no SQL com escape de wildcards `LIKE` (`%`, `_`, `\`), consultando apenas nomes de chaves (`env_variables.key`) sem nunca decifrar valores.
- As respostas de erro utilizam payloads estruturados `AppError` e nunca expõem secrets, hashes de senha ou a chave mestra.
- Proteção contra CSRF (`middleware.ts` validando `Origin`/`Sec-Fetch-Site`), `Content-Type: application/json` obrigatório (`415`), limites de tamanho de payload (`413`) e headers de segurança (`CSP`, `X-Frame-Options: DENY`, `HSTS`, `nosniff`, `Referrer-Policy`).

---

## 7. Atualização / Migração de Segurança

Ao atualizar uma instância existente que possua variáveis ou snapshots cifrados no formato AAD legado (`<fileId>:<key>` / `<fileId>:v<N>`), execute **antes de iniciar a versão nova**:

1. **Realize backup do PostgreSQL:**

```bash
pg_dump "$DATABASE_URL" > env-guard-backup-$(date +%Y%m%d).sql
```

2. **Execute o baseline (somente para instalações antigas criadas com `db:push`), aplique as migrations versionadas do Drizzle e rode a re-cifragem atômica de AAD (todos transacionais e idempotentes):**

```bash
pnpm db:baseline
pnpm db:migrate
pnpm --filter @env-guard/web db:migrate-aad
```

O comando `pnpm db:baseline` marca `0000_initial_schema` como já aplicada em bancos legados criados com `db:push`. Em seguida, `0001_mcp_tokens_expires_at.sql` adiciona `expires_at` como anulável, preenche tokens existentes com validade de **30 dias** (`now() + interval '30 days'`) sem apagar tokens ativos e só então aplica `SET NOT NULL`. Sem a execução prévia de `db:migrate-aad`, secrets legados falharão na validação de tag GCM porque o fallback de contexto legado foi removido para eliminar qualquer possibilidade de colisão entre variáveis e snapshots.
