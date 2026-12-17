export type StatusMotorista = 'DISPONIVEL' | 'EM_ROTA' | 'INATIVO';
export type CategoriaCNH = 'A' | 'B' | 'C' | 'D' | 'E' | 'AB' | 'AC' | 'AD' | 'AE';
export type TipoContrato = 'EFETIVO' | 'TEMPORARIO';

export interface Motorista {
    id?: number;
    nome: string;
    cnh: string;
    /** Identidade interna do motorista (login) — obrigatório. */
    email: string;
    categoriaCnh: CategoriaCNH;
    validadeCnh: string;
    cnhVencida?: boolean;
    telefone?: string;
    status: StatusMotorista;
    tipoContrato?: TipoContrato;
    dataInicioContrato: string;
    dataFimContrato?: string;
    contratoVigente: boolean;
    observacoes?: string;
    veiculoId?: number;
    placaVeiculo?: string;
    modeloVeiculo?: string;
    createdAt?: string;
}
