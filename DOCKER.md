# Docker & CI/CD — SisTran

Este documento descreve como rodar o SisTran em containers e como funciona o
pipeline de CI/CD.

## Arquitetura da stack

```
                 ┌───────────────────────────────────────-───┐
   navegador ──► │  frontend (nginx :80)                     │
                 │   • serve o SPA Angular                   │
                 │   • /api/*  ── reverse-proxy ──►  backend │
                 └───────────────────────────────┬─────────-─┘
                                                 │ (rede interna)
                          ┌──────────────────────▼───────────┐
                          │  backend (Spring Boot :8080)     │
                          └──────────────────────┬───────────┘
                                                 │
                          ┌──────────────────────▼───────────┐
                          │  db (PostgreSQL :5432)           │
                          └──────────────────────────────────┘
```

Servir o front e a API na **mesma origem** (tudo via nginx) elimina qualquer
questão de CORS: o Angular chama `/api` (relativo) e o nginx repassa ao backend.

## Arquivos adicionados

| Arquivo | Papel |
|---|---|
| `Dockerfile.backend` | Build multi-stage do Spring Boot (Gradle → JRE + `pg_dump`) |
| `Dockerfile.frontend` | Build multi-stage do Angular (Node → nginx) |
| `docker/nginx.conf` | nginx: serve o SPA + proxy `/api` → backend |
| `docker-compose.yml` | Sobe `db` + `backend` + `frontend` |
| `.env.example` | Modelo das variáveis (copie para `.env`) |
| `.dockerignore` | Mantém o contexto de build enxuto |
| `src/environment/environment.prod.ts` | Ambiente de produção (`apiUrl: '/api'`) |

> **Ajuste no `angular.json`:** foi adicionado um `fileReplacements` na
> configuração *production* para trocar `environment.ts` por
> `environment.prod.ts` no build de produção. O `ng serve` de desenvolvimento
> **não muda** — continua usando `http://localhost:8080/api`.

## Rodando localmente

Pré-requisitos: Docker (ou Podman) com Docker Compose v2.

```bash
cp .env.example .env      # opcional — ajuste as variáveis
docker compose up --build
```

- Frontend: <http://localhost>
- API (via proxy): <http://localhost/api>

Parar e limpar:

```bash
docker compose down            # para os containers
docker compose down -v         # para e apaga os volumes (banco + backups)
```

### Com Podman

```bash
podman compose up --build      # requer podman-compose, ou:
podman build -f Dockerfile.backend  -t sistrans-backend  .
podman build -f Dockerfile.frontend -t sistrans-frontend .
```

### No Windows 11

**O único pré-requisito é o [Docker Desktop](https://www.docker.com/products/docker-desktop/)**
(com o backend **WSL2**, que é o padrão). Nada mais precisa estar instalado —
Java, Node, PostgreSQL e Traccar rodam todos dentro dos containers.

**Passo a passo (PowerShell, na pasta do projeto):**

```powershell
# opção 1 — script pronto (cria o .env, sobe tudo e cria o admin do Traccar)
powershell -ExecutionPolicy Bypass -File .\iniciar.ps1

# opção 2 — manual
copy .env.example .env
docker compose up --build
```

Acesse **http://localhost:8080**.

Para criar o admin do Traccar manualmente no Windows use o **PowerShell**
(o `curl` do PowerShell é diferente — prefira `Invoke-RestMethod`):

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:8082/api/users `
  -ContentType 'application/json' `
  -Body '{"name":"SisTran Admin","email":"admin@sistrans.local","password":"sistrans123"}'
```

## Variáveis de ambiente

Definidas no `.env` (lido pelo compose). As do banco e do JWT são injetadas no
backend e **sobrescrevem** o `application.properties` em runtime (relaxed binding
do Spring — `SPRING_DATASOURCE_URL`, `APP_JWT_SECRET`, etc.).

| Variável | Padrão | Descrição |
|---|---|---|
| `DB_NAME` | `transporte_db` | Nome do banco |
| `DB_USER` | `postgres` | Usuário do banco |
| `DB_PASSWORD` | `12345` | Senha do banco |
| `JWT_SECRET` | *(placeholder)* | Segredo de assinatura do JWT |
| `WEB_PORT` | `80` | Porta pública do frontend |

Para gerar um segredo JWT forte:

```bash
openssl rand -base64 48
```

## Notas importantes

- **Migrações Flyway**: o backend valida o schema (`ddl-auto=validate`) e o Flyway
  aplica `V1..V4` no primeiro start contra um banco vazio. O `POSTGRES_DB` já cria
  o banco `transporte_db`.
- **Backup (`pg_dump`)**: o `BackupService` chama `pg_dump`, por isso a imagem do
  backend inclui o `postgresql-client`. Os arquivos vão para o volume `backups`.
- **LDAP embutido**: continua ativo (conforme o `application.properties` atual),
  com as contas de teste. Isso é intencional por ora — ver o relatório de
  auditoria (`Relatorio-Auditoria-OWASP-SisTran.pdf`, achado **A5-01**) antes de ir
  para produção.
- **Segredos no `application.properties`**: o arquivo é embutido no jar (o app
  precisa dele). As variáveis do compose sobrescrevem banco e JWT em runtime, mas
  a mitigação completa (rotacionar/remover do Git) está no relatório, achados
  **A2-01/A2-02**.

## Rastreamento GPS (Traccar)

O rastreamento das viagens usa o **Traccar** como motor de GPS. A interface do
Traccar **não é usada** — o SisTran apenas consome a API REST dele.

```
  App do motorista (futuro)  ──GPS (OsmAnd, :5055)──►  Traccar  ──REST (:8082)──►  SisTran
```

- Cada **motorista** tem um `rastreadorUniqueId` (um "device" no Traccar). O app,
  na viagem, envia as posições ao Traccar usando esse id.
- O SisTran expõe, por **viagem** (tarefa):
  - `GET /api/rastreamento/viagem/{tarefaId}/atual` — posição atual (ao vivo).
  - `GET /api/rastreamento/viagem/{tarefaId}/rota` — rota (ao vivo se em
    andamento; do banco se concluída).
  - `PUT /api/rastreamento/motorista/{id}/device` — associa/registra o device do
    motorista (corpo: `{"uniqueId":"..."}`). Só ADMIN/SUPER_ADMIN.
- Ao **concluir** a viagem, o SisTran puxa a rota do Traccar e a grava na tabela
  `rastreamento` (snapshot), para o histórico não depender da retenção do Traccar.

### Configuração inicial (uma vez)

O Traccar sobe com auto-cadastro habilitado só para criar o primeiro usuário
admin. Com a stack no ar, crie o admin que o backend vai usar:

```bash
curl -X POST http://localhost:8082/api/users \
  -H 'Content-Type: application/json' \
  -d '{"name":"SisTran Admin","email":"admin@sistrans.local","password":"sistrans123"}'
```

Use os **mesmos** e-mail/senha das variáveis `TRACCAR_USER`/`TRACCAR_PASSWORD`.
O admin fica persistido no volume `traccar-data` (só precisa recriar se apagar o
volume com `down -v`).

### Simulando o app (enquanto ele não existe)

O device manda posições pelo protocolo OsmAnd, na porta **5055**:

```bash
curl "http://localhost:5055/?id=<uniqueId>&lat=2.8235&lon=-60.6714&speed=15&timestamp=$(date +%s)"
```

Depois, com uma viagem **EM_ANDAMENTO** para esse motorista, a posição aparece em
`GET /api/rastreamento/viagem/{tarefaId}/atual`.

### Notas de produção

- **Desabilite o auto-cadastro** depois de criar o admin: em `docker/traccar.xml`
  trocar `web.registration` para `false`.
- Trocar a senha do admin do Traccar (e as variáveis `TRACCAR_*`).
- Para volume alto, aponte o Traccar para um **PostgreSQL dedicado**
  (`database.*` em `docker/traccar.xml`) em vez do H2 embutido.
- Se `TRACCAR_ENABLED=false`, o rastreamento é desligado sem quebrar o resto do
  sistema (posição/rota retornam vazio).
