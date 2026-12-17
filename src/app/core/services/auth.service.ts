import { Injectable, computed, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environment/environment';
import { UnifiedLoginRequest, LoginResponse, Role } from '../models/auth.model';

const STORAGE_KEY = 'desloca_auth';

interface AuthState {
    token: string;
    role: Role;
    nome: string;
    usuario: string;
    primeiroAcesso: boolean;
    podeSolicitarViagem: boolean;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
    private url = `${environment.apiUrl}/auth`;

    private state = signal<AuthState | null>(this.carregarDoStorage());

    readonly token = computed(() => this.state()?.token ?? null);
    readonly role = computed(() => this.state()?.role ?? null);
    readonly nome = computed(() => this.state()?.nome ?? null);
    readonly usuario = computed(() => this.state()?.usuario ?? null);
    readonly autenticado = computed(() => this.state() !== null);
    readonly primeiroAcesso = computed(() => this.state()?.primeiroAcesso ?? false);
    /** Calculado pelo backend a partir da role — só USUARIO_COMUM não pode solicitar. */
    readonly podeSolicitarViagem = computed(() => this.state()?.podeSolicitarViagem ?? false);

    constructor(private http: HttpClient) {}

    /** LOGIN UNIFICADO — envia login + senha, o backend decide a role. */
    login(dados: UnifiedLoginRequest): Observable<LoginResponse> {
        return this.http.post<LoginResponse>(`${this.url}/login`, dados)
            .pipe(tap((resp) => this.salvarSessao(resp)));
    }

    definirSenhaPrimeiroAcesso(senha: string): Observable<void> {
        return this.http.patch<void>(`${this.url}/motorista/senha`, { senha })
            .pipe(tap(() => this.marcarSenhaDefinida()));
    }

    logout(): void {
        localStorage.removeItem(STORAGE_KEY);
        this.state.set(null);
    }

    rotaInicial(): string {
        switch (this.role()) {
            case 'SUPER_ADMIN': return '/home';
            case 'ADMIN': return '/admin';
            case 'MOTORISTA': return this.primeiroAcesso() ? '/motorista/primeiro-acesso' : '/motorista';
            case 'SOLICITANTE': return '/solicitante';
            case 'USUARIO_COMUM': return '/login';
            default: return '/login';
        }
    }

    private marcarSenhaDefinida(): void {
        const atual = this.state();
        if (!atual) return;
        const novoEstado: AuthState = { ...atual, primeiroAcesso: false };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(novoEstado));
        this.state.set(novoEstado);
    }

    private salvarSessao(resp: LoginResponse): void {
        const novoEstado: AuthState = {
            token: resp.token,
            role: resp.role,
            nome: resp.nome,
            usuario: resp.usuario,
            primeiroAcesso: resp.primeiroAcesso,
            podeSolicitarViagem: resp.podeSolicitarViagem ?? false
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(novoEstado));
        this.state.set(novoEstado);
    }

    private carregarDoStorage(): AuthState | null {
        const bruto = localStorage.getItem(STORAGE_KEY);
        if (!bruto) return null;
        try {
            const parsed = JSON.parse(bruto) as AuthState;
            if (parsed.podeSolicitarViagem === undefined) parsed.podeSolicitarViagem = false;
            return parsed;
        } catch {
            return null;
        }
    }
}
