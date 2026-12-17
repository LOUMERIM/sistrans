// ---------------------------------------------------------------------
//  Chamadas de autenticação. Endpoints reais do backend (namespace
//  /api/externo — dedicado ao app mobile, ver ExternoAuthController; o app
//  web usa os equivalentes em /api/auth, mesmos serviços por baixo):
//    POST  /api/externo/auth/login  → LoginResponse (só motorista, sem
//                                      tentativa de admin)
//    PATCH /api/externo/auth/senha  → 204 (define senha no 1º acesso)
// ---------------------------------------------------------------------
import { api } from './client';
import { LoginRequest, LoginResponse } from '../types/api';

export async function login(body: LoginRequest): Promise<LoginResponse> {
  const { data } = await api.post<LoginResponse>('/externo/auth/login', body);
  return data;
}

export async function definirSenhaPrimeiroAcesso(senha: string): Promise<void> {
  // Requer o token do 1º acesso já salvo (role MOTORISTA).
  await api.patch('/externo/auth/senha', { senha });
}
