export type RoleUsuario = 'SUPER_ADMIN' | 'ADMIN' | 'SOLICITANTE' | 'USUARIO_COMUM';

export interface usuario {
    id?: number;
    login: string;
    nome: string;
    role: RoleUsuario;
    ativo: boolean;
    /** Calculado pelo backend a partir da role — só USUARIO_COMUM é false. Não é mais configurável. */
    podeSolicitarViagem?: boolean;
    /** true = conta "espelho" do Active Directory (auto-cadastrada no 1º login, sem senha local). */
    contaAd?: boolean;
    createdAt?: string;
}
