export interface AuditLog {
    id?: number;
    usuario: string;
    role?: string;
    acao: string;
    entidade: string;
    entidadeId?: string;
    detalhes?: string;
    ip?: string;
    createdAt?: string;
}
