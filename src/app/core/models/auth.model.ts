export type Role = 'SUPER_ADMIN' | 'ADMIN' | 'MOTORISTA' | 'SOLICITANTE' | 'USUARIO_COMUM';

export interface LoginResponse {
    token: string;
    tipo: string;
    role: Role;
    nome: string;
    usuario: string;
    primeiroAcesso: boolean;
    podeSolicitarViagem?: boolean;
}

/** Login unificado — envia login + senha, o backend decide a role. */
export interface UnifiedLoginRequest {
    login: string;
    senha?: string;
}

export interface AdminLoginRequest {
    login: string;
    senha: string;
}

export interface MotoristaLoginRequest {
    email: string;
    senha?: string;
}
