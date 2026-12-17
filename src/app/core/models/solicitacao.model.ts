import { TipoUso } from './tarefa.model';

export type StatusSolicitacao = 'PENDENTE' | 'ACEITA' | 'RECUSADA' | 'EDITADA_PENDENTE';
/** URBANA não tem antecedência mínima; INTERMUNICIPAL exige 3 dias. */
export type TipoTrajeto = 'URBANA' | 'INTERMUNICIPAL';

/** Parada intermediária devolvida pelo backend (parada já persistida). */
export interface Parada {
    id?: number;
    ordem: number;
    descricao: string;
}

/** Parada enviada no request de criação/edição (sem ordem — o service calcula). */
export interface ParadaRequest {
    descricao: string;
}

export interface SolicitacaoViagem {
    id?: number;
    solicitanteId?: number;
    solicitanteNome?: string;
    solicitanteLogin?: string;
    descricaoOrigem: string;
    descricaoDestino: string;
    tipoUso: TipoUso;
    tipoTrajeto: TipoTrajeto;
    qtdPassageiros?: number | null;
    kgCarga?: number | null;
    dataViagem: string;
    observacoes?: string;
    /** Se true, o próprio solicitante vai dirigir (sem motorista atribuído). */
    conduzidoPeloSolicitante?: boolean;
    /** Documento SEI que autoriza o uso do veículo — obrigatório quando conduzidoPeloSolicitante é true. */
    documentoSei?: string | null;
    statusTarefa?: StatusSolicitacao;
    status?: StatusSolicitacao;
    comentarioRecusa?: string | null;
    tarefaId?: number | null;
    paradas?: Parada[];
    createdAt?: string;
    updatedAt?: string;
}

export interface SolicitacaoViagemRequest {
    descricaoOrigem: string;
    descricaoDestino: string;
    tipoUso: TipoUso;
    tipoTrajeto: TipoTrajeto;
    qtdPassageiros?: number | null;
    kgCarga?: number | null;
    dataViagem: string;
    observacoes?: string;
    conduzidoPeloSolicitante?: boolean;
    documentoSei?: string | null;
    paradas?: ParadaRequest[];
}
