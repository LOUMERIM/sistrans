export type TipoDocumentoVeiculo = 'CRLV' | 'SEGURO' | 'IPVA' | 'TACOGRAFO' | 'ANTT' | 'OUTRO';

export interface DocumentoVeiculo {
    id?: number;
    veiculoId: number;
    placaVeiculo?: string;
    modeloVeiculo?: string;
    tipoDocumento: TipoDocumentoVeiculo;
    numero?: string;
    dataEmissao?: string;
    dataVencimento: string;
    vencido?: boolean;
    diasParaVencer?: number;
    observacoes?: string;
    createdAt?: string;
}

export interface DocumentoVeiculoRequest {
    veiculoId: number;
    tipoDocumento: TipoDocumentoVeiculo;
    numero?: string;
    dataEmissao?: string;
    dataVencimento: string;
    observacoes?: string;
}