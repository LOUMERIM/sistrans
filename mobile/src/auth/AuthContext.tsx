// ---------------------------------------------------------------------
//  Estado de autenticação global. Guarda o usuário logado e o JWT (no
//  SecureStore), expõe login/logout e reidrata a sessão ao abrir o app.
// ---------------------------------------------------------------------
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  ReactNode,
} from 'react';
import {
  login as loginApi,
  definirSenhaPrimeiroAcesso as definirSenhaApi,
} from '../api/auth.api';
import { setUnauthorizedHandler } from '../api/client';
import { saveToken, getToken, clearToken } from './token';
import { LoginResponse } from '../types/api';

interface Sessao {
  token: string;
  role: LoginResponse['role'];
  nome: string;
  usuario: string;
  primeiroAcesso: boolean;
}

interface AuthState {
  carregando: boolean;
  sessao: Sessao | null;
  entrar: (login: string, senha: string) => Promise<LoginResponse>;
  definirSenha: (novaSenha: string) => Promise<void>;
  sair: () => Promise<void>;
}

const AuthContext = createContext<AuthState | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [carregando, setCarregando] = useState(true);
  const [sessao, setSessao] = useState<Sessao | null>(null);

  const sair = useCallback(async () => {
    await clearToken();
    setSessao(null);
  }, []);

  // Sessão expirada (401) → derruba o estado local.
  useEffect(() => {
    setUnauthorizedHandler(() => setSessao(null));
  }, []);

  // Reidrata: se há token salvo, considera logado (o backend valida a cada chamada).
  useEffect(() => {
    (async () => {
      const token = await getToken();
      if (token) {
        // Sessão mínima; telas recarregam os dados do backend com este token.
        setSessao((s) => s ?? { token, role: 'MOTORISTA', nome: '', usuario: '', primeiroAcesso: false });
      }
      setCarregando(false);
    })();
  }, []);

  const entrar = useCallback(async (login: string, senha: string) => {
    const resp = await loginApi({ email: login, senha });
    await saveToken(resp.token);
    setSessao({
      token: resp.token,
      role: resp.role,
      nome: resp.nome,
      usuario: resp.usuario,
      primeiroAcesso: resp.primeiroAcesso,
    });
    return resp;
  }, []);

  // Define a senha no 1º acesso (o token de 1º acesso já está salvo). Depois
  // limpa a flag primeiroAcesso para liberar o app.
  const definirSenha = useCallback(async (novaSenha: string) => {
    await definirSenhaApi(novaSenha);
    setSessao((s) => (s ? { ...s, primeiroAcesso: false } : s));
  }, []);

  return (
    <AuthContext.Provider value={{ carregando, sessao, entrar, definirSenha, sair }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de <AuthProvider>');
  return ctx;
}
