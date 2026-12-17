export interface GastoConsumo {
    id?: number;
    veiculoId: number;
    placaVeiculo?: string;
    tarefaId?: number | null;
    motoristaId?: number | null;
    nomeMotorista?: string | null;
    dataAbastecimento?: string;
    tipoCombustivel: string;
    litrosKwh: number;
    valorUnitario?: number;
    valorTotal: number;
    postoLocal?: string;
    temRecibo?: boolean;
    reciboExpiraEm?: string | null;
    createdAt?: string;
}

export interface GastoConsumoRequest {
    tipoCombustivel: string;
    litrosKwh: number;
    /** Se informado, o servidor SEMPRE recalcula valorTotal (litrosKwh * valorUnitario). */
    valorUnitario?: number | null;
    /** Só é usado como veio quando valorUnitario está ausente. */
    valorTotal?: number | null;
    postoLocal?: string;
    dataAbastecimento?: string;
}
