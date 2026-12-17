export type StatusTarefa = 'AGENDADA' | 'EM_ANDAMENTO' | 'CONCLUIDA' | 'CANCELADA';
export type TipoUso = 'CARGA' | 'PASSAGEIRO' | 'MISTO';

export interface Tarefa {
    id?: number;
    veiculoId?: number;
    placaVeiculo?: string;
    modeloVeiculo?: string;
    motoristaId?: number;
    nomeMotorista?: string;
    tipoUso: TipoUso;
    descricaoOrigem: string;
    descricaoDestino: string;
    kmEsperada?: number;
    kmRodada?: number;
    statusTarefa: StatusTarefa;
    observacoes?: string;
    dataAgendada?: string;
    dataInicio?: string;
    dataFim?: string;
    createdAt?: string;
    kmInicioOdometro?: number;
    kmFinalOdometro?: number;
}
