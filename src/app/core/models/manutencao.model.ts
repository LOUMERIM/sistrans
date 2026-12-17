export type TipoManutencao = 'PREVENTIVA' | 'CORRETIVA';

export interface Manutencao {
    id?: number;
    veiculoId: number;
    placaVeiculo?: string;
    dataManutencao?: string;
    tipoManutencao: TipoManutencao;
    descricao: string;
    valorTotal: number;
    oficina?: string;
    kmNaManutencao?: number;
    createdAt?: string;
}
