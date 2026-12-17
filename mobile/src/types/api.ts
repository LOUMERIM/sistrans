// ---------------------------------------------------------------------
//  Tipos espelhando os DTOs do backend Spring (mantenha sincronizado).
//  Fonte: dto/response/LoginResponse.java, dto/response/TarefaResponse.java
// ---------------------------------------------------------------------

export type Role =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'SOLICITANTE'
  | 'USUARIO_COMUM'
  | 'MOTORISTA';

export type StatusTarefa =
  | 'AGENDADA'
  | 'EM_ANDAMENTO'
  | 'CONCLUIDA'
  | 'CANCELADA';

export type TipoUso = 'CARGA' | 'PASSAGEIRO' | 'MISTO';

// POST /api/auth/motorista/login  (corpo) — MotoristaLoginRequest.java
export interface LoginRequest {
  email: string; // login do motorista e identidade interna (V14 — documento de cadastro foi removido)
  senha: string; // pode ser vazia no 1º acesso do motorista
}

// POST /api/auth/motorista/login  (resposta) — LoginResponse.java
export interface LoginResponse {
  token: string;
  tipo: string; // "Bearer"
  role: Role;
  nome: string;
  usuario: string; // login (admin) ou e-mail (motorista)
  primeiroAcesso: boolean;
  podeSolicitarViagem: boolean;
}

// GET /api/tarefas/minhas  (item) — TarefaResponse.java
export interface Tarefa {
  id: number;
  veiculoId: number | null;
  placaVeiculo: string | null;
  modeloVeiculo: string | null;
  motoristaId: number | null;
  nomeMotorista: string | null;
  descricaoOrigem: string;
  descricaoDestino: string;
  kmEsperada: number | null;
  kmRodada: number | null;
  statusTarefa: StatusTarefa;
  observacoes: string | null;
  dataAgendada: string | null; // ISO date (yyyy-MM-dd)
  dataInicio: string | null; // ISO date-time
  dataFim: string | null;
  createdAt: string | null;
  tipoUso: TipoUso | null;
  kmInicioOdometro: number | null;
  kmFinalOdometro: number | null;
}

// PATCH /api/tarefas/{id}/concluir  (corpo) — ConcluirTarefaRequest.java
export interface ConcluirTarefaRequest {
  kmFinalOdometro?: number | null;
  kmRodada?: number | null;
}

// Um ponto de GPS enviado ao backend (endpoint de ingestão a criar — ver README).
export interface PingRequest {
  tarefaId: number | null; // viagem em andamento, se houver
  lat: number;
  lon: number;
  timestamp: string; // ISO-8601
  speed?: number | null; // km/h
  accuracy?: number | null; // metros
  battery?: number | null; // 0..100
}

// Resposta do ping — PingResponse.java. continuar=false quando a viagem já não
// está mais EM_ANDAMENTO (concluída/cancelada por qualquer via) — o
// tracking.ts usa isso pra parar o rastreamento sozinho.
export interface PingResponse {
  continuar: boolean;
}

// ------------------------ Chat ------------------------
export type RemetenteChat = 'ADMIN' | 'MOTORISTA';

// GET /api/chat/minhas-conversas (item) — ConversaChatResponse
export interface Conversa {
  tarefaId: number;
  motoristaId: number | null;
  motoristaNome: string | null;
  motoristaTelefone: string | null;
  placaVeiculo: string | null;
  descricaoOrigem: string;
  descricaoDestino: string;
  statusTarefa: StatusTarefa;
  dataAgendada: string | null;
  ultimaMensagem: string | null;
  ultimoRemetente: RemetenteChat | null;
  ultimaMensagemEm: string | null;
  naoLidas: number;
}

// GET /api/chat/tarefas/{id}/mensagens (item) — MensagemChatResponse
export interface MensagemChat {
  id: number;
  tarefaId: number | null;
  remetenteTipo: RemetenteChat;
  remetenteNome: string;
  conteudo: string;
  lida: boolean;
  redigida: boolean;
  createdAt: string;
}

// -------------------- Ocorrências --------------------
export type TipoOcorrencia =
  | 'ACIDENTE'
  | 'AVARIA_CARGA'
  | 'PROBLEMA_MECANICO'
  | 'ATRASO'
  | 'DESVIO_ROTA'
  | 'OUTRO';

export type StatusOcorrencia = 'REGISTRADA' | 'EM_ANALISE' | 'RESOLVIDA';

// POST /api/ocorrencias (corpo) — OcorrenciaIncidenteRequest
export interface OcorrenciaRequest {
  tarefaId: number;
  tipo: TipoOcorrencia;
  descricao: string;
  localizacao?: string | null;
}

// GET /api/ocorrencias/minhas (item) — OcorrenciaIncidenteResponse
export interface Ocorrencia {
  id: number;
  tarefaId: number | null;
  rotaTarefa: string | null;
  motoristaId: number | null;
  nomeMotorista: string | null;
  placaVeiculo: string | null;
  tipo: TipoOcorrencia;
  descricao: string;
  localizacao: string | null;
  status: StatusOcorrencia;
  comentarioAdmin: string | null;
  createdAt: string;
  updatedAt: string | null;
}

// ------------------- Abastecimento -------------------
// Tipos fixos só para o seletor da UI — o backend aceita string livre em
// tipoCombustivel (ver GastoConsumo.java), sem enum/migração para isso.
export const TIPOS_COMBUSTIVEL = ['Gasolina', 'Diesel', 'Etanol', 'GNV', 'Elétrico'] as const;
export type TipoCombustivel = (typeof TIPOS_COMBUSTIVEL)[number];

// GET/POST /api/gastos/consumo/eu (item) — GastoConsumoResponse.java
export interface Abastecimento {
  id: number;
  veiculoId: number;
  placaVeiculo: string | null;
  tarefaId: number | null;
  motoristaId: number | null;
  nomeMotorista: string | null;
  dataAbastecimento: string;
  tipoCombustivel: string;
  litrosKwh: number;
  valorUnitario: number | null;
  valorTotal: number;
  postoLocal: string | null;
  latitude: number | null;
  longitude: number | null;
  temRecibo: boolean;
  reciboExpiraEm: string | null;
  createdAt: string | null;
}
