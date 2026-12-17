# 🚛 SisTran — Sistema de Gestão de Transporte

Sistema full-stack para gerenciamento de frotas de transporte, com gestão de veículos, motoristas, tarefas (rotas), solicitações de viagem, ocorrências/incidentes, manutenções, **chat de viagem**, **rastreamento GPS (Traccar)** e relatórios financeiros.

Componentes: **backend** (Spring Boot), **frontend web** (Angular) e **app mobile do motorista** (React Native + Expo). Sobe via **Docker/Compose**.

A interface segue a identidade do protótipo *Lavrado em Pauta* (IHM): tinta azul-marinho com âmbar de destaque sobre fundo claro, fonte do sistema, tema claro/escuro e foco bem visível.

---

## 📋 Sumário

- [Visão Geral](#visão-geral)
- [Arquitetura](#arquitetura)
- [Tecnologias](#tecnologias)
- [Estrutura do Projeto](#estrutura-do-projeto)
- [Perfis de Usuário](#perfis-de-usuário)
- [Funcionalidades](#funcionalidades)
- [Banco de Dados](#banco-de-dados)
- [Como Rodar](#como-rodar)
- [Credenciais de Teste](#credenciais-de-teste)
- [API Endpoints](#api-endpoints)

---

## Visão Geral

O **SisTrans** é um sistema de gerenciamento de transporte que atende três perfis de usuário: **Desenvolvedor** (super admin), **Admin** (gestor da frota) e **Solicitante** (secretários e funcionários que pedem viagens) e **Motorista** (motoristas efetivos e temporários que executam as rotas).

O sistema cobre todo o ciclo: o solicitante pede uma viagem → o admin avalia e cria uma tarefa → o motorista executa a rota → o sistema registra KM, ocorrências e custos → o admin acompanha tudo via dashboard com relatórios exportáveis.

---

## Arquitetura

```
┌───────────────────────────────────────────────────────┐
│                    Frontend (Angular 17)              │
│  ┌───────────┐  ┌────────────┐  ┌──────────────────┐  │
│  │  Admin    │  │ Motorista  │  │   Solicitante    │  │
│  │  Painel   │  │  Painel    │  │    Painel        │  │
│  └─────┬─────┘  └──────┬─────┘  └────────┬─────────┘  │
│        └───────────────┴─────────────────┘            │
│                    Auth Interceptor (JWT)             │
└────────────────────────┬──────────────────────────────┘
                         │ HTTP / REST API
┌────────────────────────┴─────────────────────────────┐
│                 Backend (Spring Boot 3)              │
│  ┌───────────┐  ┌───────────┐  ┌───────────────────┐ │
│  │Controllers│→ │ Services  │→ │  Repositories     │ │
│  │@RestCtrl  │  │@Service   │  │  JpaRepository    │ │
│  │@PreAuthor │  │@Transac   │  │  JOIN FETCH       │ │
│  └───────────┘  └───────────┘  └──────┬────────────┘ │
│                                       │              │
│      Security (JWT + Active Directory)│              │
│         Flyway (Migrations V1-V7)     │              │
└───────────────────────────────────────┼──────────────┘
                                        │
                         ┌──────────────┴──────────────┐
                         │     PostgreSQL 16           │
                         │  transporte_db              │
                         └─────────────────────────────┘
```

Além do web, há o **app mobile do motorista** (React Native + Expo, pasta
`mobile/`) que consome a mesma API `/api` e envia GPS em segundo plano para o
**Traccar** (via backend). Ver [`mobile/README.md`](./mobile/README.md).

---

## Tecnologias

### Backend
- **Java 17** + **Spring Boot 3.2.5** (Gradle 8.5)
- **Spring Security** — autenticação stateless via JWT
- **Spring Data JPA / Hibernate** — ORM com sessão lazy (open-in-view=false)
- **Flyway** — migrations versionadas (V1 a V7)
- **PostgreSQL 16** — banco de dados relacional
- **Active Directory (LDAP)** — login dos não-motoristas via `ActiveDirectoryLdapAuthenticationProvider` (configurável por env; LDAP embutido para dev)
- **Traccar** — motor de rastreamento GPS (ingestão OsmAnd na 5055, leitura pela API REST)
- **Lombok** — redução de boilerplate · **BCrypt** — hash de senhas

### Frontend (web)
- **Angular 17** — standalone components, signals, lazy loading
- **Angular Material** — UI components (Datepicker, Table, Select, Checkbox, etc.)
- **RxJS** — programação reativa · **TypeScript** — tipagem estática

### Mobile (app do motorista)
- **React Native + Expo (SDK 57, RN 0.86, React 19)** — TypeScript
- **React Navigation** (abas inferiores) · **expo-location + expo-task-manager** (GPS em background)
- **axios** (JWT) · **expo-secure-store** (token) · ver [`mobile/README.md`](./mobile/README.md)

### Infra
- **Docker / Docker Compose** — sobe db + backend + frontend + traccar (ver [`DOCKER.md`](./DOCKER.md))

---

## Estrutura do Projeto

```
src/
├── main/
│   ├── java/com/loumerim/demo/
│   │   ├── controller/          # REST Controllers (9)
│   │   ├── service/             # Camada de negócio (9)
│   │   ├── repository/          # Interfaces JPA (9)
│   │   ├── model/               # Entidades JPA (9)
│   │   │   └── enums/           # Enums (9)
│   │   ├── dto/
│   │   │   ├── request/         # DTOs de entrada (16)
│   │   │   └── response/        # DTOs de saída (10)
│   │   ├── security/            # JWT, SecurityConfig, Guards (6)
│   │   ├── exception/           # Handlers globais (3)
│   │   └── TransporteApplication.java
│   └── resources/
│       ├── db/migration/        # 7 scripts SQL (V1-V7)
│       ├── ldap/                # LDIF para AD embutido (dev)
│       └── application.properties
│
├── app/                         # Frontend Angular
│   ├── core/
│   │   ├── models/              # Interfaces TypeScript (8)
│   │   ├── services/            # Serviços HTTP (8)
│   │   ├── guards/              # AuthGuard, PrimeiroAcessoGuard
│   │   └── interceptors/        # AuthInterceptor (JWT)
│   ├── features/
│   │   ├── admin/               # Painel administrativo
│   │   │   ├── dashboard/       # Dashboard + relatórios + exportação
│   │   │   ├── solicitacoes/    # Gestão de solicitações de viagem
│   │   │   ├── veiculos/        # CRUD de veículos
│   │   │   ├── tarefas/         # CRUD de tarefas
│   │   │   ├── motoristas/      # CRUD de motoristas
│   │   │   ├── manutencoes/     # Gestão de manutenções e combustível
│   │   │   ├── ocorrencias/     # Gestão de ocorrências/incidentes
│   │   │   ├── usuarios/        # CRUD de usuários
│   │   │   └── layout/          # Sidebar + topbar
│   │   ├── motorista/           # Painel do motorista (mobile-first)
│   │   │   ├── tarefas_motorista/    # Minhas tarefas + KM automático
│   │   │   ├── ocorrencias_motorista/ # Registro de ocorrências
│   │   │   ├── manutencoes_motorista/ # Registro de manutenções
│   │   │   └── layout/          # Bottom-nav + notificações
│   │   ├── solicitante/         # Painel do solicitante
│   │   │   ├── nova-solicitacao/     # Form de nova viagem
│   │   │   ├── minhas-solicitacoes/  # Histórico + edição
│   │   │   └── layout/          # Bottom-nav
│   │   ├── auth/
│   │   │   └── login/           # Login unificado
│   │   └── home/                # Home do desenvolvedor
│   └── app.routes.ts            # Rotas principais com guards
│
└── test/                        # Testes unitários
    └── java/.../
        ├── service/             # TarefaTransporteServiceTest, etc.
        └── controller/          # VeiculoControllerTest
```

---

> **`mobile/`** (raiz do repo) — app do motorista (React Native + Expo):
> abas `Viagens · Chat · Ocorrências · Sair`, login por e-mail e GPS em
> segundo plano. Detalhes em [`mobile/README.md`](./mobile/README.md).

---

## Perfis de Usuário

| Perfil | Enum | Descrição |
|--------|------|-----------|
| **Desenvolvedor** | `SUPER_ADMIN` | Acesso total. Pode entrar em qualquer painel (admin, motorista, solicitante). Gerencia usuários. |
| **Admin** | `ADMIN` | Gestão da frota: veículos, motoristas, tarefas, solicitações, ocorrências, manutenções. |
| **Solicitante** | `SOLICITANTE` | Pode solicitar viagens (se tiver permissão) e editar solicitações aceitas. |
| **Motorista** | `MOTORISTA` | Vê tarefas atribuídas, inicia/conclui rotas com KM automático, registra ocorrências e manutenções. |

---

## Funcionalidades

### 🔐 Autenticação
- Login unificado (`POST /api/auth/login`) — JWT stateless com role no token
- **Não-motoristas (admin/solicitante):** entram com o **nome de usuário** (`example`)
  ou o e-mail institucional; o backend usa a parte antes do `@` e autentica no
  **Active Directory** via `ActiveDirectoryLdapAuthenticationProvider`, que forma
  o UPN `usuario@AD_DOMAIN` no bind. Config por env: `AD_URL`, `AD_DOMAIN`,
  `AD_BASE_DN` (sem elas, usa o LDAP embutido de dev). Contas locais (ex.: `godmin`)
  são checadas antes do AD.
- **Motoristas:** login pelo **e-mail cadastrado** (podem ser externos à
  instituição, então sem completar domínio). Internamente o documento de cadastro
  segue como identidade (subject do JWT).
- Primeiro acesso do motorista define a própria senha (`PATCH /api/auth/motorista/senha`)

### 🚗 Gestão de Veículos (Admin)
- CRUD completo (placa, modelo, marca, ano, tipo de uso, capacidade, status)
- Tipos: CARGA, PASSAGEIRO, MISTO
- Status: DISPONIVEL, EM_ROTA, MANUTENCAO
- Quilometragem atualizada automaticamente ao concluir tarefas

### 👥 Gestão de Motoristas (Admin)
- CRUD com documento de cadastro (substitui CPF)
- Tipos de contrato: EFETIVO ou TEMPORÁRIO (com vigência)
- Validação automática de CNH (vencida → bloqueia alocação)
- Validação de contrato (encerrado → bloqueia alocação)
- Atribuição de veículo ao motorista
- Status: DISPONIVEL, EM_ROTA, INATIVO

### 📋 Gestão de Tarefas (Admin)
- Criação com seleção de motorista e veículo
- Campo de data da tarefa (hoje = imediata/EM_ANDAMENTO, futura = AGENDADA)
- KM automático: ao iniciar, guarda odômetro inicial; ao concluir, motorista informa odômetro final e sistema calcula KM rodada
- Ciclo: AGENDADA → EM_ANDAMENTO → CONCLUIDA | CANCELADA
- Matching por tipo de uso (CARGA ↔ CARGA, PASSAGEIRO ↔ PASSAGEIRO, MISTO exige MISTO)

### 📝 Solicitações de Viagem (Solicitante + Admin)
- Solicitante cria pedido com origem, destino, tipo, passageiros/carga e data (mínimo 3 dias)
- MatDatepicker para seleção de data
- Admin aceita (cria tarefa) ou recusa (com comentário)
- Solicitante pode editar solicitação aceita → volta para EDITADA_PENDENTE
- Admin aceita edição: se já tem tarefa vinculada, atualiza a tarefa existente (não cria nova)
- Status: PENDENTE → ACEITA | RECUSADA | EDITADA_PENDENTE

### 🚨 Ocorrências/Incidentes (Motorista + Admin)
- Motorista registra ocorrência durante rota (ACIDENTE, AVARIA_CARGA, PROBLEMA_MECANICO, ATRASO, DESVIO_ROTA, OUTRO)
- Campos: tarefa, tipo, descrição, localização
- Admin gerencia: muda status (REGISTRADA → EM_ANALISE → RESOLVIDA) e comenta
- Cards com chips coloridos por tipo e status

### 🔧 Manutenções e Combustível (Admin)
- Aba Manutenções: registro de manutenções preventivas/corretivas com valor, oficina, KM
- Aba Combustível: registro de abastecimentos com tipo, litros, valor unitário/total, posto
- Tabelas com linha de totais
- Exclusão direta

### 📊 Dashboard (Admin)
- 9 cards de estatísticas (veículos, motoristas, tarefas, solicitações, ocorrências)
- Auto-refresh a cada 30 segundos
- Relatório de KM (Esperado vs Real com variação colorida)
- Relatório de Manutenções (top 10 + total)
- Relatório de Combustível (top 10 + total)
- Resumo financeiro (3 cards: manutenção + combustível + custo total)
- Tarefas em andamento (tabela)
- **Importação em lote** (botão *Importar*): `POST /api/importacao/{veiculos|motoristas|manutencoes|combustivel}` (ADMIN/SUPER_ADMIN). O front lê o **CSV** (`;`, UTF-8 ou Windows-1252) e envia as linhas por nome de coluna; o backend (`ImportacaoService`) monta os mesmos `*Request` do cadastro manual, valida com Bean Validation e grava **linha a linha** (uma linha com erro não barra as outras). A resposta traz `importados` e a lista `erros` (linha + motivo). Manutenções importadas não mudam o status do veículo (`registrarHistorico`); motoristas importados ficam sem senha (definem no 1º acesso). Limite de 1000 linhas por envio. XLSX ainda não é lido.
- **Exportação de Relatórios**: botão que abre modal com checkboxes (KM, Manutenções, Combustível, Histórico de Tarefas) e formato (CSV, XLSX, PDF). Múltiplos relatórios geram arquivo unificado.

### 🔔 Notificações (Motorista)
- Badge numérico na bottom-nav quando há novas tarefas atribuídas
- Polling a cada 60s
- Marca como visualizadas ao entrar na tela de tarefas

### 📱 Painel do Motorista (Mobile-First)
- Bottom-nav: Tarefas, Ocorrências, Manutenções, Sair
- Tarefa ativa em destaque (gradient azul)
- Conclusão com KM final do odômetro (cálculo automático)
- Relatório de KM pessoal
- Histórico de tarefas com status visíveis
- Registro de ocorrências e manutenções

### 💬 Chat da Viagem (Motorista + Admin)
- Conversa vinculada a cada viagem (tarefa), entre o motorista e o setor de transporte
- Motorista: `GET /api/chat/minhas-conversas`, `GET/POST /api/chat/tarefas/{id}/mensagens`
- Abrir a conversa marca as mensagens do outro lado como lidas; badge de não lidas
- LGPD: admin pode **tarjar** mensagens com dado sensível (auditado)

### 📍 Rastreamento GPS (Traccar)
- Cada motorista tem um device no Traccar (auto-provisionado no 1º ping: `mot-{id}`)
- O **app** envia GPS em segundo plano ao backend (`POST /api/rastreamento/ping`),
  que repassa ao Traccar (protocolo OsmAnd, porta 5055) — o app não fala direto com o Traccar
- Posição ao vivo e rota da viagem: `GET /api/rastreamento/viagem/{id}/atual` e `/rota`
- Ao concluir a viagem, a rota é **persistida** no banco (snapshot), independente da retenção do Traccar
- Admin associa/troca device: `PUT /api/rastreamento/motorista/{id}/device`

### 📲 App Mobile do Motorista (React Native + Expo)
- Abas inferiores **Viagens · Chat · Ocorrências · Sair** (mesmo padrão do web)
- Login por e-mail; iniciar/concluir viagem; chat; registro de ocorrências
- **Rastreamento automático**: inicia ao começar a viagem e encerra ao concluir
- Consome a mesma API `/api`. Setup e build em [`mobile/README.md`](./mobile/README.md) e [`mobile/DEV-BUILD.md`](./mobile/DEV-BUILD.md)

---

## Banco de Dados

### Migrations Flyway (V1 a V7)

| Versão | Descrição |
|--------|-----------|
| V1 | Schema inicial: veiculo, tarefa_transporte, gasto_consumo, gasto_manutencao, motoristas, solicitacao_viagem, ocorrencia_incidente, rastreamento, usuarios + views e dados seed |
| V2 | Auditoria (`audit_log`) |
| V3 | Gestão de documentos de veículo (`documento_veiculo`) |
| V4 | Chat da viagem (`mensagem_chat`) + colunas de tarjamento LGPD |
| V5 | Rastreamento via Traccar (`motoristas.rastreador_unique_id`, `rastreamento.tarefa_id`) |
| V6 | Otimização de índices (índice composto da rota; remoção de índices de baixa seletividade) |
| V7 | Login do motorista por e-mail (índice único case-insensitive em `lower(email)`) |

### Tabelas Principais

- **veiculo** — frota de veículos
- **motoristas** — motoristas (efetivos e temporários)
- **tarefa_transporte** — tarefas/rotas
- **solicitacao_viagem** — pedidos de viagem dos solicitantes
- **ocorrencia_incidente** — ocorrências durante rotas
- **gasto_manutencao** — gastos de manutenção
- **gasto_consumo** — abastecimentos
- **usuarios** — admins, desenvolvedores e solicitantes
- **rastreamento** — pontos de GPS (rota das viagens)
- **mensagem_chat** — mensagens do chat de viagem (motorista ↔ admin)
- **documento_veiculo** — documentos do veículo (CRLV, seguro, IPVA…)
- **audit_log** — trilha de auditoria

---

## Como Rodar

### Opção A — Docker (recomendado)

Sobe tudo (banco + backend + frontend + traccar) com um comando. Detalhes,
variáveis e uso no Windows em [`DOCKER.md`](./DOCKER.md).

```bash
cp .env.example .env          # ajuste senhas/segredos
docker compose up --build     # (ou "podman compose up --build")
# Front: http://localhost:8080   ·   API: http://localhost:8080/api
```

O Flyway aplica as migrations (V1–V7) automaticamente na 1ª subida do backend.

### Opção B — Local (sem Docker)

**Pré-requisitos:** Java 17 · Node.js 18+ e npm · PostgreSQL 15+ · Angular CLI 17+

### Backend

```bash
# 1. Criar o banco no PostgreSQL
createdb transporte_db

# 2. Configurar credenciais em src/main/resources/application.properties
spring.datasource.url=jdbc:postgresql://localhost:5432/transporte_db
spring.datasource.username=postgres
spring.datasource.password=sua_senha

# 3. Compilar e rodar
./gradlew clean build
./gradlew bootRun
```

O Flyway aplicará as migrations automaticamente na primeira inicialização.

### Frontend

```bash
# 1. Instalar dependências
npm install

# 2. Configurar API URL em src/environment/environment.ts
export const environment = {
  production: false,
  apiUrl: 'http://localhost:8080/api'
};

# 3. Rodar
npm start
```

Acesse: `http://localhost:4200`

---

## Credenciais de Teste

| Login | Senha | Perfil | Observação |
|-------|-------|--------|------------|
| `godmin` | `godsecret` | Desenvolvedor | Conta local; acesso total a qualquer painel |
| `secretario.ti` | `secretario123` | Solicitante | Pode solicitar viagens |
| `estagiario.ti` | `estagio123` | Solicitante | Vê mensagem "Fale com seu superior" |
| E-mail do motorista (ex.: `marcos@email.com`) | (definida no 1º acesso) | Motorista | Login por **e-mail** (motoristas do seed da V1); no app mobile |

> Não-motoristas entram com o nome de usuário (`godmin`, `secretario.ti`) ou o
> e-mail institucional. Motoristas entram pelo e-mail cadastrado (com senha vazia
> no 1º acesso, quando definem a senha).

---

## API Endpoints

> 📘 **Contrato completo e sempre atualizado — Swagger / OpenAPI.**
> O backend expõe a documentação gerada automaticamente a partir do código
> (todos os ~90 endpoints, com corpos de request/response, validações e status):
> - **Swagger UI:** `http://localhost:8090/swagger-ui.html`
> - **OpenAPI JSON:** `http://localhost:8090/v3/api-docs`
>
> No Swagger, clique em **Authorize** e cole o `token` do `/api/auth/login` para
> testar os endpoints protegidos. A porta 8090 é a do backend exposto direto
> (fora do nginx) — configurável via `BACKEND_PORT`. As tabelas abaixo são um
> **resumo** dos principais endpoints; o Swagger é a fonte canônica.

### Autenticação
| Método | Endpoint | Descrição |
|--------|----------|-----------|
| POST | `/api/auth/login` | Login unificado (login + senha) |
| PATCH | `/api/auth/motorista/senha` | Motorista define senha no 1º acesso |

### Veículos
| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/api/veiculos` | Listar (opcional: ?status=) |
| GET | `/api/veiculos/{id}` | Buscar por ID |
| POST | `/api/veiculos` | Criar |
| PUT | `/api/veiculos/{id}` | Atualizar |
| DELETE | `/api/veiculos/{id}` | Excluir |

### Motoristas
| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/api/motoristas` | Listar (opcional: ?status=) |
| GET | `/api/motoristas/disponiveis` | Motoristas prontos para alocar |
| POST | `/api/motoristas` | Criar |
| PUT | `/api/motoristas/{id}` | Atualizar |
| PATCH | `/api/motoristas/{id}/veiculo?veiculoId=X` | Atrelar veículo |
| PATCH | `/api/motoristas/{id}/senha` | Definir senha |
| PATCH | `/api/motoristas/{id}/inativar` | Inativar |
| PATCH | `/api/motoristas/{id}/ativar` | Ativar |

### Tarefas
| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/api/tarefas` | Listar (opcional: ?status=, ?veiculoId=) |
| GET | `/api/tarefas/minhas` | Tarefas do motorista logado |
| POST | `/api/tarefas` | Criar (com motoristaId, veiculoId, dataAgendada) |
| PATCH | `/api/tarefas/{id}/iniciar` | Iniciar tarefa |
| PATCH | `/api/tarefas/{id}/concluir` | Concluir (com kmFinalOdometro) |
| PATCH | `/api/tarefas/{id}/cancelar` | Cancelar (com motivo) |
| PATCH | `/api/tarefas/{id}/atualizar-dados` | Atualizar origem/destino/tipo/data |
| PATCH | `/api/tarefas/{id}/motorista?motoristaId=X` | Atribuir motorista |
| DELETE | `/api/tarefas/{id}/motorista` | Remover motorista |

### Solicitações de Viagem
| Método | Endpoint | Descrição |
|--------|----------|-----------|
| POST | `/api/solicitacoes` | Solicitante cria pedido |
| GET | `/api/solicitacoes/minhas` | Solicitante lista suas |
| GET | `/api/solicitacoes` | Admin lista todas |
| GET | `/api/solicitacoes/pendentes/count` | Dashboard: pendentes |
| GET | `/api/solicitacoes/concluidas/count` | Dashboard: concluídas |
| PATCH | `/api/solicitacoes/{id}/aceitar` | Admin aceita |
| PATCH | `/api/solicitacoes/{id}/recusar` | Admin recusa (com comentário) |
| PUT | `/api/solicitacoes/{id}/editar` | Solicitante edita aceita |
| PATCH | `/api/solicitacoes/{id}/aceitar-edicao` | Admin aceita edição |

### Ocorrências
| Método | Endpoint | Descrição |
|--------|----------|-----------|
| POST | `/api/ocorrencias` | Motorista registra |
| GET | `/api/ocorrencias/minhas` | Motorista lista suas |
| GET | `/api/ocorrencias` | Admin lista todas |
| GET | `/api/ocorrencias/registradas/count` | Dashboard |
| PATCH | `/api/ocorrencias/{id}` | Admin atualiza status/comentário |

### Chat da Viagem
| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/api/chat/minhas-conversas` | Motorista: suas conversas |
| GET | `/api/chat/conversas` | Admin: conversas ativas |
| GET | `/api/chat/tarefas/{id}/mensagens` | Histórico da conversa (marca lidas) |
| POST | `/api/chat/tarefas/{id}/mensagens` | Enviar mensagem |
| PATCH | `/api/chat/mensagens/{id}/redigir` | Admin: tarjar mensagem (LGPD) |

### Rastreamento (Traccar)
| Método | Endpoint | Descrição |
|--------|----------|-----------|
| POST | `/api/rastreamento/ping` | App do motorista envia posição GPS |
| GET | `/api/rastreamento/viagem/{tarefaId}/atual` | Posição ao vivo da viagem |
| GET | `/api/rastreamento/viagem/{tarefaId}/rota` | Rota da viagem (ao vivo ou snapshot) |
| PUT | `/api/rastreamento/motorista/{id}/device` | Admin associa/troca o device |

### Manutenções e Combustível
| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/api/gastos/manutencao` | Listar (opcional: ?veiculoId=) |
| POST | `/api/gastos/manutencao?veiculoId=X` | Registrar |
| DELETE | `/api/gastos/manutencao/{id}` | Excluir |
| GET | `/api/gastos/manutencao/eu` | Motorista: suas manutenções |
| POST | `/api/gastos/manutencao/eu` | Motorista: registrar |
| GET | `/api/gastos/consumo` | Listar abastecimentos |
| POST | `/api/gastos/consumo?veiculoId=X` | Registrar abastecimento |
| DELETE | `/api/gastos/consumo/{id}` | Excluir |

### Usuários
| Método | Endpoint | Descrição |
|--------|----------|-----------|
| GET | `/api/usuarios` | Listar (apenas Desenvolvedor) |
| POST | `/api/usuarios` | Criar admin/solicitante |
| PUT | `/api/usuarios/{id}` | Atualizar |
| PATCH | `/api/usuarios/{id}/senha` | Redefinir senha |
| PATCH | `/api/usuarios/{id}/ativo` | Ativar/desativar |
| DELETE | `/api/usuarios/{id}` | Excluir |

---

## 📄 Licença

**SisTran v1.0.0** © 2026
