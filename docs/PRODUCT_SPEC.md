# Env Guard — Especificação de Produto (Product Specification)

Documento completo de especificações do **Env Guard**: Design System, direção visual, paleta de cores, requisitos funcionais, requisitos não funcionais e User Stories em formato BDD completo com cenários de erro.

---

## 1. Visão do Produto

O **Env Guard** é um cofre web seguro para armazenar, organizar, versionar e sincronizar arquivos `.env` e variáveis de ambiente sensíveis (secrets). Ele resolve o problema clássico de arquivos `.env` trafegando em chats, planilhas ou desatualizados em monorepos com múltiplos serviços, adicionando:

- Organização hierárquica por **Projeto → Ambiente (`development`, `staging`, `production`) → Pasta do `.env`** (ex.: `.env`, `apps/web/.env.local`, `apps/api/.env`).
- **Perfis de usuário (RBAC)** com controle de acesso granular por ambiente.
- **Barreira de senha obrigatória (Argon2id)** para abrir qualquer projeto e manipular seus secrets.
- **Cifragem Envelope (HKDF-SHA256 + AES-256-GCM)** em **PostgreSQL**.
- **Servidor MCP em TypeScript** que mantém arquivos `.env` locais sincronizados de forma segura com backup automático `.env.bak`.

---

## 2. Design System & Direção Visual

### 2.1 Direção Estética
- **Conceito:** *Dark-first Minimalist Security Vault* (inspirado em Linear e Vercel).
- **Personalidade:** Precisão cirúrgica, superfícies em carbono profundo, bordas hairline `1px` em tons quentes (`Warm Stone`), tipografia monoespaçada para chaves/secrets/caminhos e acento **Amber/Gold (`#F59E0B`)** evocando chave, cofre e selo de autenticação.
- **Biblioteca Base:** `shadcn/ui` + Tailwind CSS v4 + Lucide Icons, totalmente baseado em tokens CSS semânticos com alternância **Dark (padrão) / Light**.

### 2.2 Paleta de Cores (Tokens CSS)

| Token CSS | Dark (Padrão) | Light | Aplicação |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#0B0B0A` | `#FAF9F6` | Fundo principal (Carbono / Warm Alabaster) |
| `--bg-surface` | `#131210` | `#FFFFFF` | Sidebar, cards, modais e painéis elevados |
| `--bg-subtle` | `#1B1917` | `#F5F5F4` | Campos de texto, editor `.env`, fundo de hover |
| `--border-hairline` | `#292524` | `#E7E5E4` | Bordas sutis `1px` (Warm Stone) |
| `--accent-primary` | `#F59E0B` | `#B45309` | Botão primário, ícone de chave/cofre, foco |
| `--accent-hover` | `#D97706` | `#92400E` | Estado hover de ações primárias |
| `--accent-foreground` | `#0C0A09` | `#FFFFFF` | Texto sobre botões/ações primárias (`--accent-primary`) |
| `--accent-muted` | `rgba(245,158,11,0.12)` | `rgba(180,83,9,0.12)` | Highlight de item ativo, superfícies de destaque Amber |
| `--text-primary` | `#F5F5F4` | `#1C1917` | Títulos, labels principais |
| `--text-secondary` | `#A8A29E` | `#44403C` | Descrições, subtítulos, metadados |
| `--text-muted` | `#78716C` | `#66615C` | Placeholders, timestamps, dicas |
| `--status-dev` | `#38BDF8` | `#0369A1` | Aba e badge ambiente `Desenvolvimento` (`development`) |
| `--status-staging` | `#F59E0B` | `#92400E` | Aba e badge ambiente `Homologação` (`staging`) |
| `--status-prod` | `#F43F5E` | `#BE123C` | Aba, badge e alerta ambiente `Produção` (`production`) |
| `--status-verified` | `#10B981` | `#065F46` | Status cifrado / sincronização bem-sucedida |
| `--status-danger` | `#EF4444` | `#B91C1C` | Erros, revogação, exclusão |
| `--badge-amber-text` | `#FBBF24` | `#92400E` | Texto de badges Amber (`ADMIN`, `MCP`, expirado) e aviso de token |
| `--badge-amber-bg` | `rgba(245,158,11,0.14)` | `rgba(217,119,6,0.16)` | Fundo de badges e banners Amber |
| `--badge-amber-border` | `rgba(245,158,11,0.35)` | `rgba(180,83,9,0.40)` | Borda de badges e banners Amber |
| `--notice-success-text` | `#34D399` | `#065F46` | Texto de banners de sucesso, pílula `Desbloqueado` e diff `+chave` |
| `--notice-error-text` | `#FB7185` | `#9F1239` | Texto de banners de erro, eventos negados e diff `-chave` |

> **Nota de acessibilidade:** Ajustado para contraste WCAG AA (`>= 4.5:1` em texto) nos dois temas. No tema claro: botão primário (`#FFFFFF` sobre `#B45309` = **5.02:1**, hover `#92400E` = **7.09:1**), badge `ADMIN` (`#92400E` sobre `--badge-amber-bg` = **5.97:1**), banner de sucesso (`#065F46` sobre tint verde = **6.25:1**), banner de erro (`#9F1239` sobre tint rosa = **6.42:1**), aba/badge `Homologação` (`#92400E` = **5.26:1** / **5.86:1**), badge `verified` (`#065F46` sobre `#F5F5F4` = **5.88:1**) e `--text-muted` (`#66615C` sobre `#FFFFFF` = **6.12:1**).

### 2.3 Tipografia

| Papel | Família | Peso | Detalhes |
| :--- | :--- | :--- | :--- |
| Display / Títulos | `Plus Jakarta Sans` | `600`, `700` | `letter-spacing: -0.02em` |
| Corpo / UI | `Plus Jakarta Sans` | `400`, `500` | Base `14px`, `line-height: 1.5` |
| Chaves, Secrets & Paths | `JetBrains Mono` | `400`, `500` | `font-variant-numeric: tabular-nums` |

### 2.4 Elemento Assinatura (Signature UI)
1. **Vault Unlock Gate:** Ao acessar um projeto trancado, o conteúdo de secrets permanece indisponível no servidor (`HTTP 423`) e a tela exibe um cofre minimalista centralizado com ícone de chave Amber exigindo a senha da conta (Argon2id).
2. **Live Unlock Countdown Pill:** Enquanto desbloqueado, a barra superior exibe `Unlocked · 09:45` em fonte monoespaçada com um botão imediato `Lock now`.
3. **Mascaramento Inteligente:** Valores exibidos como `••••••••••••` por padrão; ao clicar em revelar, um temporizador silencioso oculta novamente após **15 segundos**.

### 2.5 Wireframe Principal

```text
+----------------------+-------------------------------------------------------------------+
| ENV GUARD  [Key]     |  Projeto: star-api  [Unlocked 09:42 | Lock]   [Ctrl+K] [Tema] [U] |
+----------------------+-------------------------------------------------------------------+
| PROJETOS             |  Ambientes: [ Development ]  [ Staging ]  [ Production * ]        |
|  > star-api   [open] |                                                                   |
|    web-portal [lock] |  Pasta .env:  (apps/api/.env)  (apps/web/.env.local)  [+ Pasta]   |
|    billing    [lock] +-------------------------------------------------------------------+
|                      |  [ Tabela ] [ Raw .env ]    [ Importar ] [ .env.example ] [Salvar]|
| SISTEMA              |  ---------------------------------------------------------------  |
|  MCP Tokens          |  DATABASE_URL     | •••••••••••••••••••••• | [Ver] [Copiar] [x]  |
|  Auditoria           |  JWT_SECRET       | •••••••••••••••••••••• | [Ver] [Copiar] [x]  |
|  Perfis & Equipe     |  STRIPE_WEBHOOK   | •••••••••••••••••••••• | [Ver] [Copiar] [x]  |
|                      |  ---------------------------------------------------------------  |
|  [ + Novo Projeto ]  |  Versão v4 · AES-256-GCM · [Histórico & Rollback]                 |
+----------------------+-------------------------------------------------------------------+
```

---

## 3. Requisitos Funcionais (RF)

| ID | Nome | Descrição |
| :--- | :--- | :--- |
| **RF-01** | Autenticação de Usuários | Registro, login e logout com hash de senha **Argon2id** e cookie de sessão `HttpOnly`. O primeiro usuário cadastrado assume automaticamente o perfil `ADMIN`. |
| **RF-02** | Perfis de Usuário (RBAC) | Três perfis (`ADMIN`, `DEVELOPER`, `VIEWER`) com permissões configuráveis por projeto e por ambiente (`development`, `staging`, `production`). |
| **RF-03** | Gestão de Projetos | Criar, listar, editar metadados e excluir projetos com `slug` único, descrição e membros associados. |
| **RF-04** | Divisão por Ambiente | Todo projeto organiza seus arquivos em três ambientes isolados: `development`, `staging` e `production`. |
| **RF-05** | Múltiplos `.env` por Pasta | Cada ambiente suporta múltiplos arquivos `.env` identificados por pasta relativa + nome do arquivo (ex.: `.`, `apps/web`, `apps/api` + `.env`, `.env.local`). |
| **RF-06** | Gate de Senha por Projeto | Para visualizar, copiar, importar, editar ou fazer rollback de `.env`s de um projeto, o usuário deve confirmar sua senha (Argon2id), abrindo sessão temporária de 10 minutos no PostgreSQL com botão de trava imediata. |
| **RF-07** | Editor Tabela & Raw `.env` | Alternar entre edição linha-a-linha (`KEY`, `VALUE`, descrição) e editor de texto bruto `.env`, validando formato de chaves e duplicidades. |
| **RF-08** | Importação & Exportação | Importar variáveis colando texto `.env` ou subindo arquivo; exportar `.env` decifrado ou gerar `.env.example` contendo apenas chaves e comentários. |
| **RF-09** | Versionamento & Rollback | Cada gravação gera uma nova versão (`v1`, `v2`, ...) com snapshot cifrado, diff visual de chaves (adicionadas/removidas/alteradas) e rollback em 1 clique. |
| **RF-10** | Tokens MCP com Escopo | Criar, listar (somente prefixo `eg_live_...`) e revogar tokens de API restritos a projeto, lista de ambientes permitidos e escopos (`read`, `write`). |
| **RF-11** | Servidor MCP de Sync | Expor tools `list_projects`, `list_env_files`, `diff_env_file`, `sync_env_file` (criando `.env.bak`), `push_env_changes` e `generate_env_example`. |
| **RF-12** | Logs de Auditoria | Registrar ator, ação, origem (`WEB` ou `MCP`), projeto, ambiente, caminho do arquivo e timestamp, com filtros na interface. |
| **RF-13** | Busca Global por Chave | Pesquisa rápida (`Ctrl/Cmd + K`) por nome de chave `KEY` nos projetos/ambientes permitidos ao usuário, sem nunca retornar valores antes do desbloqueio. |

---

## 4. Requisitos Não Funcionais (RNF)

| ID | Categoria | Especificação |
| :--- | :--- | :--- |
| **RNF-01** | Segurança de Senhas | Hashing **Argon2id** (`memoryCost: 65536`, `timeCost: 3`, `parallelism: 4`) e comparações de hash em tempo constante (`crypto.timingSafeEqual`). |
| **RNF-02** | Envelope Encryption | Derivação de chave exclusiva por projeto via **HKDF-SHA256** a partir da `ENV_GUARD_MASTER_KEY`, combinada com **AES-256-GCM** (IV aleatório de 96 bits + AuthTag de 128 bits) por variável e por snapshot. |
| **RNF-03** | Proteção Brute-Force | Rate limiting progressivo no login e no desbloqueio de projeto (bloqueio temporário após 5 falhas em janela de 5 minutos, retornando `HTTP 429`). |
| **RNF-04** | Segurança MCP | Tokens armazenados somente como hash **SHA-256**; bloqueio rigoroso contra *path traversal* (`..`, caminhos absolutos fora do workspace); backup automático `.env.bak` antes de sobrescrever. |
| **RNF-05** | Privacidade na Interface | Valores mascarados por padrão, auto-ocultação após 15 segundos ao revelar e redação de secrets em logs e respostas de erro. |
| **RNF-06** | Persistência & Docker | **PostgreSQL 16+** gerenciado via **Drizzle ORM** com `docker-compose.yml` subindo banco e aplicação em um comando. |
| **RNF-07** | Arquitetura & Código | **Vertical Slice** por domínio, TypeScript `strict`, **Zod**, hierarquia de erros `AppError` mapeada para HTTP, **ESLint + Prettier**, SOLID (SRP, DIP+DI), DRY, Bouncer Pattern, máximo de 100 linhas por arquivo e zero comentários no código. |
| **RNF-08** | Testes & CI | Vitest unitário (criptografia, MCP e slices com repositórios mockados via DI), testes de integração contra PostgreSQL real no Docker e workflow GitHub Actions CI (`lint`, `format:check`, `typecheck`, `test:unit`, `test:integration`, `build`). |

---

## 5. User Stories (Formato BDD Completo)

### Grupo 1 — Core Cofre

#### US-01: Cadastro, Login Seguro e Sessão
- **Como** usuário da plataforma
- **Quero** criar minha conta e autenticar com e-mail e senha protegida por Argon2id
- **Para que** meu acesso ao cofre de secrets seja individual e seguro.
- **Critérios de Aceite:**
  - **Dado** que não existem usuários no sistema, **Quando** eu me registro com nome, e-mail válido e senha forte (mín. 8 caracteres), **Então** a senha é armazenada como hash Argon2id, minha conta recebe perfil `ADMIN` e uma sessão `HttpOnly` é criada.
  - **Dado** uma conta existente, **Quando** informo e-mail e senha válidos no login, **Então** sou redirecionado para `/dashboard`.
- **Cenários de Erro:**
  - **Dado** um e-mail já cadastrado, **Quando** tento registrar novamente, **Então** a API retorna `HTTP 409 (ConflictError)` informando que o e-mail já está em uso.
  - **Dado** uma senha incorreta, **Quando** tento autenticar, **Então** a API retorna `HTTP 401 (UnauthorizedError)` sem revelar se o e-mail existe.
  - **Dado** 5 falhas consecutivas em 5 minutos para o mesmo e-mail/IP, **Quando** tento novamente, **Então** a API retorna `HTTP 429 (RateLimitedError)` com tempo de espera.

#### US-02: Gestão de Projetos, Ambientes e Pastas de `.env`
- **Como** Developer ou Admin
- **Quero** criar projetos com ambientes (`development`, `staging`, `production`) e cadastrar múltiplos arquivos `.env` informando a pasta exata
- **Para que** a estrutura do cofre espelhe perfeitamente meus repositórios e monorepos.
- **Critérios de Aceite:**
  - **Dado** que estou autenticado como `ADMIN` ou `DEVELOPER`, **Quando** crio o projeto `star-platform`, **Então** os três ambientes (`development`, `staging`, `production`) são inicializados automaticamente.
  - **Dado** que estou no projeto desbloqueado, **Quando** adiciono pasta `apps/web` e arquivo `.env.local` no ambiente `development`, **Então** o registro aparece na lista de arquivos daquele ambiente.
- **Cenários de Erro:**
  - **Dado** um `slug` já existente, **Quando** tento criar outro projeto igual, **Então** retorna `HTTP 409 (ConflictError)`.
  - **Dado** um caminho inválido contendo `../` ou caminho absoluto `/etc/passwd`, **Quando** tento cadastrar a pasta, **Então** a validação Zod rejeita com `HTTP 400 (ValidationError)`.

#### US-03: Desbloqueio de Projeto por Senha (Unlock Gate)
- **Como** usuário autenticado
- **Quero** reconfirmar minha senha da conta ao abrir um projeto
- **Para que** ninguém acesse ou copie meus `.env`s caso meu computador fique desbloqueado.
- **Critérios de Aceite:**
  - **Dado** que abro um projeto ainda trancado, **Quando** o frontend requisita os arquivos do projeto, **Então** a API retorna `HTTP 423 (ProjectLockedError)` e a UI exibe o *Vault Unlock Gate*.
  - **Dado** o *Vault Unlock Gate*, **Quando** informo minha senha correta, **Então** o servidor valida via Argon2id, grava uma sessão em `project_unlock_sessions` válida por 10 minutos, envia cookie `HttpOnly`, registra `PROJECT_UNLOCKED` na auditoria e libera a visualização dos `.env`s com contador regressivo.
- **Cenários de Erro:**
  - **Dado** senha errada no *Vault Unlock Gate*, **Quando** envio o formulário, **Então** retorna `HTTP 401`, registra `UNLOCK_FAILED` na auditoria e incrementa o contador de rate limit.
  - **Dado** 5 falhas seguidas no unlock, **Quando** tento novamente, **Então** retorna `HTTP 429 (RateLimitedError)`.
  - **Dado** que passaram 10 minutos do unlock, **Quando** tento ler ou salvar variáveis, **Então** a API retorna `HTTP 423` e a UI trava o projeto novamente.

#### US-04: Trava Manual Instantânea
- **Como** usuário com projeto desbloqueado
- **Quero** clicar em `Lock now` no cabeçalho
- **Para que** eu possa trancar os secrets imediatamente ao encerrar meu uso.
- **Critérios de Aceite:**
  - **Dado** um projeto desbloqueado, **Quando** clico em `Lock now`, **Então** a sessão correspondente é removida do PostgreSQL, o cookie é limpo, registra-se `PROJECT_LOCKED` na auditoria e o *Vault Unlock Gate* volta a bloquear a tela.

---

### Grupo 2 — Colaboração & RBAC

#### US-05: Perfis de Usuário e Permissão por Ambiente
- **Como** Admin
- **Quero** atribuir perfis (`ADMIN`, `DEVELOPER`, `VIEWER`) e definir quais ambientes cada membro pode acessar em um projeto
- **Para que** desenvolvedores trabalhem em `development` e `staging` sem risco de alterar `production`.
- **Critérios de Aceite:**
  - **Dado** que sou `ADMIN`, **Quando** adiciono um membro como `DEVELOPER` com permissão em `["development", "staging"]`, **Então** ele consegue desbloquear o projeto e editar apenas esses dois ambientes.
  - **Dado** um membro `VIEWER` com acesso a `["development"]`, **Quando** desbloqueia o projeto, **Então** pode visualizar/copiar secrets de `development`, mas controles de edição/importação/rollback ficam desabilitados.
- **Cenários de Erro:**
  - **Dado** um `VIEWER`, **Quando** envia requisição `PUT` para alterar variáveis diretamente na API, **Então** recebe `HTTP 403 (ForbiddenError)`.
  - **Dado** um `DEVELOPER` sem permissão em `production`, **Quando** tenta acessar ou editar `production`, **Então** recebe `HTTP 403 (ForbiddenError)`.
  - **Dado** o único `ADMIN` do sistema, **Quando** tenta rebaixar o próprio perfil, **Então** retorna `HTTP 400 (ValidationError)` impedindo o sistema de ficar sem administrador.

---

### Grupo 3 — Produtividade `.env`

#### US-06: Editor Estruturado, Raw `.env` e Mascaramento com Auto-Hide
- **Como** Developer
- **Quero** editar variáveis em tabela ou texto bruto `.env` com valores mascarados por padrão
- **Para que** eu trabalhe com agilidade sem expor credenciais na tela.
- **Critérios de Aceite:**
  - **Dado** um arquivo `.env` aberto, **Quando** a tabela renderiza, **Então** todos os valores aparecem como `••••••••••••`.
  - **Dado** que clico em revelar uma variável, **Quando** passam 15 segundos, **Então** o valor volta automaticamente para o estado mascarado.
  - **Dado** que alterno para modo `Raw .env`, edito e salvo, **Então** todas as variáveis são cifradas individualmente com AES-256-GCM (chave HKDF do projeto) e persistidas no PostgreSQL.
- **Cenários de Erro:**
  - **Dado** uma chave com espaços ou caracteres inválidos (ex.: `MY KEY=123`), **Quando** tento salvar, **Então** retorna `HTTP 400 (ValidationError)` apontando a chave inválida.

#### US-07: Importação, Exportação e `.env.example`
- **Como** Developer
- **Quero** colar um `.env` existente para importar em massa e gerar `.env.example` limpo
- **Para que** eu migre projetos rapidamente e documente variáveis no Git sem vazar valores.
- **Critérios de Aceite:**
  - **Dado** um texto `.env` válido com comentários e aspas, **Quando** importo no arquivo selecionado, **Então** o parser extrai todas as chaves/valores corretamente e cria uma nova versão cifrada.
  - **Dado** um arquivo com variáveis salvas, **Quando** clico em exportar `.env.example`, **Então** o arquivo gerado contém todas as chaves (`KEY=`) sem nenhum valor sensível.
- **Cenários de Erro:**
  - **Dado** que o projeto está trancado, **Quando** tento exportar ou importar via API, **Então** retorna `HTTP 423 (ProjectLockedError)`.

#### US-08: Histórico de Versões, Diff Visual e Rollback
- **Como** Admin ou Developer com escrita
- **Quero** consultar versões anteriores de um `.env`, visualizar quais chaves mudaram e restaurar uma versão anterior
- **Para que** eu reverta configurações quebradas em segundos.
- **Critérios de Aceite:**
  - **Dado** que salvo alterações em um `.env` na versão `v2`, **Quando** o salvamento conclui, **Então** o sistema grava `v3` com snapshot cifrado e preserva `v1` e `v2`.
  - **Dado** o histórico aberto, **Quando** clico em restaurar `v2`, **Então** o arquivo passa para `v4` com os valores exatos da `v2` e registra `ENV_ROLLBACK` na auditoria.
- **Cenários de Erro:**
  - **Dado** um número de versão inexistente, **Quando** solicito rollback, **Então** retorna `HTTP 404 (NotFoundError)`.

#### US-09: Busca Global por Chave (`Ctrl/Cmd + K`)
- **Como** Developer
- **Quero** pesquisar um nome de chave (ex.: `STRIPE_SECRET`) em todos os projetos permitidos
- **Para que** eu localize rapidamente em qual projeto, ambiente e pasta ela existe.
- **Critérios de Aceite:**
  - **Dado** que pressiono `Ctrl+K` e digito `STRIPE`, **Quando** a busca executa, **Então** recebo uma lista com `projectSlug`, `environment`, `folderPath`, `fileName` e `key` apenas dos projetos/ambientes a que tenho acesso, **sem nenhum valor retornado**.
  - **Dado** um resultado da busca, **Quando** clico nele, **Então** sou levado ao projeto/ambiente/arquivo correspondente (exigindo desbloqueio caso o projeto esteja trancado).

---

### Grupo 4 — Fluxo MCP & IA

#### US-10: Gestão de Tokens MCP com Escopo
- **Como** Developer ou Admin
- **Quero** gerar tokens de API restritos a um projeto, ambientes específicos e escopos (`read` ou `read+write`)
- **Para que** meu agente de IA atualize `.env` de desenvolvimento sem jamais acessar produção.
- **Critérios de Aceite:**
  - **Dado** que crio um token para `star-api` apenas em `development` com escopo `read`, **Quando** o token é gerado, **Então** o valor completo `eg_live_...` é exibido apenas uma vez e somente seu hash SHA-256 e prefixo são armazenados no PostgreSQL.
  - **Dado** que revogo um token, **Quando** o MCP tenta usá-lo, **Então** a API rejeita imediatamente com `HTTP 401`.
- **Cenários de Erro:**
  - **Dado** um token restrito a `development`, **Quando** o MCP requisita `production`, **Então** a API retorna `HTTP 403 (ForbiddenError)`.

#### US-11: Sincronização Automática de `.env`, Diff e Push via MCP
- **Como** Developer usando um agente de IA com MCP
- **Quero** comparar, sincronizar e enviar variáveis do `.env` na pasta exata cadastrada no Env Guard
- **Para que** meu ambiente local fique sempre alinhado sem intervenção manual.
- **Critérios de Aceite:**
  - **Dado** um arquivo local `apps/web/.env.local` desatualizado, **Quando** o agente chama `diff_env_file`, **Então** recebe listas exatas de chaves `missingLocally`, `extraLocally` e `changed` sem imprimir segredos em texto claro.
  - **Dado** que o agente chama `sync_env_file`, **Quando** o arquivo já existe localmente, **Então** o MCP copia o conteúdo anterior para `apps/web/.env.local.bak`, escreve o novo conteúdo na pasta exata e registra `MCP_SYNC` na auditoria.
  - **Dado** um token com escopo `write`, **Quando** o agente chama `push_env_changes`, **Então** novas chaves locais são cifradas e versionadas no Env Guard com log `MCP_PUSH`.
- **Cenários de Erro:**
  - **Dado** que um caminho configurado ou solicitado tenta escapar do diretório raiz do workspace (`../../.ssh/id_rsa`), **Quando** o MCP valida o caminho via `path-guard`, **Então** a operação é abortada imediatamente com erro de segurança antes de tocar o disco.
  - **Dado** um token apenas `read`, **Quando** tenta executar `push_env_changes`, **Então** a API retorna `HTTP 403 (ForbiddenError)`.

---

### Grupo 5 — Governança & Auditoria

#### US-12: Trilha Completa de Auditoria
- **Como** Admin
- **Quero** consultar todos os eventos críticos realizados via Web ou MCP
- **Para que** haja rastreabilidade completa de acessos e mudanças em secrets.
- **Critérios de Aceite:**
  - **Dado** ações de login, desbloqueio, falha de unlock, revelação, edição, rollback, criação/revogação de token e sync MCP, **Quando** abro `/audit`, **Então** visualizo tabela filtrável por projeto, origem (`WEB` / `MCP`) e tipo de ação com ator e data/hora exata.
- **Cenários de Erro:**
  - **Dado** que um usuário sem acesso a determinado projeto consulta `/audit`, **Quando** a listagem é montada, **Então** eventos de projetos não autorizados são omitidos (exceto para `ADMIN` global).
