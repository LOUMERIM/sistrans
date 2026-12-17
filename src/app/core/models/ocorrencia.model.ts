export type StatusOcorrencia = 'REGISTRADA' | 'EM_ANALISE' | 'RESOLVIDA';
export type TipoOcorrencia = 'ACIDENTE' | 'AVARIA_CARGA' | 'PROBLEMA_MECANICO' | 'ATRASO' | 'DESVIO_ROTA' | 'OUTRO';

export interface OcorrenciaIncidente {
    id?: number;
    tarefaId?: number;
    rotaTarefa?: string;
    motoristaId?: number;
    nomeMotorista?: string;
    placaVeiculo?: string;
    tipo: TipoOcorrencia;
    descricao: string;
    localizacao?: string;
    status: StatusOcorrencia;
    comentarioAdmin?: string;
    createdAt?: string;
}

export interface OcorrenciaIncidenteRequest {
    tarefaId: number;
    tipo: TipoOcorrencia;
    descricao: string;
    localizacao?: string;
}
