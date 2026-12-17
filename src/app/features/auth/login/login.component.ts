import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../../core/services/auth.service';

@Component({
    selector: 'app-login',
    standalone: true,
    imports: [CommonModule, FormsModule, MatIconModule],
    template: `
   <div class="login-page">
  <header class="login-page__header">
    <div class="login-page__brand">
      <img src="assets/images/logo.svg" alt="" />
      <div class="login-page__system">
        <strong>Sis<b>Tran</b></strong>
        <span>Sistema de Transporte</span>
      </div>
    </div>
  </header>
  <main class="login-card" id="conteudo">
        <p class="card-title">Acesse sua conta</p>

        <form (ngSubmit)="entrar()" #f="ngForm">
          <label>
            Login / E-mail
            <input type="text" name="login" [ngModel]="login" (ngModelChange)="onLoginChange($event)"
                   autocomplete="username" placeholder="Ex: secretario.ti ou e-mail (motorista)"
                   required [disabled]="carregando()" />
          </label>

          <label>
            Senha
            <div class="senha-wrapper">
              <input [type]="mostrarSenha() ? 'text' : 'password'" name="senha" [(ngModel)]="senha"
                     autocomplete="current-password"
                     placeholder="deixe em branco no 1º acesso do motorista" [disabled]="carregando()" />
              <button type="button" class="toggle-senha" (click)="alternarSenha()"
                      [disabled]="carregando()" tabindex="-1"
                      [attr.aria-label]="mostrarSenha() ? 'Ocultar senha' : 'Mostrar senha'">
                <mat-icon>{{ mostrarSenha() ? 'visibility_off' : 'visibility' }}</mat-icon>
              </button>
            </div>
          </label>

          @if (erro()) {
            <div class="erro">
              <mat-icon>error_outline</mat-icon>
              <span>{{ erro() }}</span>
            </div>
          }

          <button type="submit" class="btn-entrar" [disabled]="carregando() || !login">
            @if (carregando()) {
              <span>Entrando...</span>
            } @else {
              <span>Entrar</span>
              <mat-icon>arrow_forward</mat-icon>
            }
          </button>
        </form>

        <div class="info-alert">
          <mat-icon class="info-icon">info</mat-icon>
          <p>Use seu login institucional (admin/solicitante) ou e-mail cadastrado (motorista).
             Motorista no primeiro acesso: entre só com o e-mail e defina a senha na sequência.</p>
        </div>
      </main>

      <footer class="login-footer">
        <p>SISTEMA DE TRANSPORTE</p>
        <p class="meta-info">V1.0.0 &nbsp;•&nbsp; SisTran</p>
      </footer>
    </div>
  `,
    styles: [`
    /* Login no padrão do protótipo de referência: papel claro, cabeçalho branco com borda,
       cartão com borda fina, campos e botões com 48 px de altura e foco âmbar. */
    .login-page {
      min-height: 100vh; width: 100%;
      background: var(--tms-bg-page);
      display: flex; flex-direction: column; align-items: center;
      font-family: var(--sans);
    }
    .login-page__header {
      width: 100%; background: var(--tms-surface); border-bottom: 1px solid var(--tms-border);
      padding: .4rem 1rem;
    }
    .login-page__brand {
      max-width: 1080px; margin: 0 auto; min-height: 48px;
      display: flex; align-items: center; gap: .6rem;
    }
    .login-page__brand img { width: 1.9rem; height: 1.9rem; }
    .login-page__system { display: flex; flex-direction: column; line-height: 1.15; }
    .login-page__system strong { color: var(--tms-text-strong); font-size: 1.12rem; font-weight: 800; }
    .login-page__system strong b { color: var(--tms-amber); }
    .login-page__system span { color: var(--tms-text-secondary); font-size: .8rem; }
    .login-card {
      width: min(440px, calc(100% - 2rem)); margin: 3rem auto 1rem;
      background: var(--tms-surface); border: 1px solid var(--tms-border); border-radius: var(--raio);
      padding: 1.6rem 1.5rem 1.4rem;
    }
    .card-title { font-size: 1.4rem; font-weight: 750; color: var(--tms-text-strong) !important; margin: 0 0 1.1rem; }
    form { display: flex; flex-direction: column; gap: 1rem; }
    label { display: flex; flex-direction: column; gap: .35rem; font-size: .9rem; font-weight: 700; color: var(--tms-text-label); }
    input {
      width: 100%; box-sizing: border-box; min-height: 48px; padding: .4rem .9rem;
      border: 2px solid var(--tms-border); border-radius: var(--raio);
      background: var(--tms-bg-page); color: var(--tms-text-body); font: inherit; font-weight: 400; font-size: 1rem;
    }
    input::placeholder { color: var(--tms-text-muted); }
    input:focus { border-color: var(--tms-primary-blue); outline: none; }
    .senha-wrapper { position: relative; display: flex; }
    .senha-wrapper input { padding-right: 3.2rem; }
    .toggle-senha {
      position: absolute; right: .25rem; top: 50%; transform: translateY(-50%);
      width: 44px; height: 44px; border: 0; background: transparent; cursor: pointer;
      color: var(--tms-text-secondary); display: grid; place-items: center; border-radius: 8px;
    }
    .toggle-senha:hover { background: var(--tms-surface-subtle); }
    .erro {
      display: flex; gap: .5rem; align-items: flex-start; padding: .7rem .8rem;
      border: 1px solid var(--tms-danger); border-left-width: 6px; border-radius: var(--raio);
      background: var(--tms-danger-bg); color: var(--tms-danger); font-size: .9rem;
    }
    .btn-entrar {
      min-height: 48px; display: inline-flex; align-items: center; justify-content: center; gap: .5rem;
      border: 2px solid var(--tms-primary-blue); background: var(--tms-primary-blue); color: #fff;
      border-radius: var(--raio); font: inherit; font-weight: 700; font-size: 1rem; cursor: pointer;
    }
    .btn-entrar:hover:not(:disabled) { background: var(--tms-text-strong); border-color: var(--tms-text-strong); }
    .btn-entrar:disabled { opacity: .55; cursor: not-allowed; }
    .info-alert {
      display: flex; gap: .6rem; margin-top: 1.2rem; padding: .8rem .9rem;
      border: 1px solid var(--tms-border); border-left: 6px solid var(--tms-accent); border-radius: var(--raio);
      background: var(--tms-surface);
    }
    .info-icon { color: var(--tms-accent); font-size: 20px; width: 20px; height: 20px; flex-shrink: 0; }
    .info-alert p { font-size: .82rem; color: var(--tms-text-secondary); line-height: 1.5; margin: 0; }
    .login-footer { text-align: center; font-size: .75rem; color: var(--tms-text-secondary); letter-spacing: .08em; text-transform: uppercase; margin: 1rem 0 2rem; }
    .login-footer p { margin: 0; }
    .meta-info { margin-top: 4px; opacity: .8; }
    @media (max-width: 480px) {
      .login-card { margin-top: 1.5rem; padding: 1.2rem 1rem; }
    }
  `]
})
export class LoginComponent {
    login = '';
    senha = '';
    carregando = signal(false);
    erro = signal<string | null>(null);
    mostrarSenha = signal(false);

    constructor(private authService: AuthService, private router: Router) {}

    onLoginChange(valor: string): void {
        const digitos = valor.replace(/\D/g, '');
        if (digitos.length > 0 && valor.replace(/[\s]/g, '').match(/^\d+$/)) {
            let formatado = digitos.slice(0, 14);
            if (digitos.length <= 4) {
                formatado = digitos;
            } else if (digitos.length <= 8) {
                formatado = digitos.slice(0, 4) + ' ' + digitos.slice(4);
            } else if (digitos.length <= 12) {
                formatado = digitos.slice(0, 4) + ' ' + digitos.slice(4, 8) + ' ' + digitos.slice(8);
            } else {
                formatado = digitos.slice(0, 4) + ' ' + digitos.slice(4, 8) + ' '
                          + digitos.slice(8, 12) + ' ' + digitos.slice(12, 14);
            }
            this.login = formatado;
        } else {
            this.login = valor;
        }
    }

    alternarSenha(): void {
        this.mostrarSenha.update(v => !v);
    }

    entrar(): void {
        if (!this.login) return;
        this.carregando.set(true);
        this.erro.set(null);

        this.authService.login({ login: this.login, senha: this.senha || undefined }).subscribe({
            next: () => {
                this.carregando.set(false);
                this.router.navigate([this.authService.rotaInicial()]);
            },
            error: (err) => {
                this.carregando.set(false);
                this.erro.set(err?.error?.mensagem ?? 'Credenciais inválidas. Verifique login e senha.');
            }
        });
    }
}