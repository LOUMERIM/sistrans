export type TipoUso = 'CARGA' | 'PASSAGEIRO' | 'MISTO';
export type StatusVeiculo = 'DISPONIVEL' | 'EM_ROTA' | 'MANUTENCAO';

export interface Veiculo {
    id?: number;
    placa: string;
    modelo: string;
    marca: string;
    anoFabricacao?: number;
    tipoUso: TipoUso;
    capacidade: number;
    status: StatusVeiculo;
    quilometragemAtual: number;
    createdAt?: string;
    updatedAt?: string;
}
