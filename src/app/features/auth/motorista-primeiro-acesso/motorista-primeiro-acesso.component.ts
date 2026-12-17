import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { AuthService } from '../../../core/services/auth.service';

@Component({
    selector: 'app-motorista-primeiro-acesso',
    standalone: true,
    imports: [CommonModule, FormsModule, MatIconModule],
    template: `
    <div class="login-wrapper">
      <div class="login-card">
        <div class="card-icon">
          <mat-icon>lock_reset</mat-icon>
        </div>
        <h1>Defina sua senha</h1>
        <p class="subtitle">
          Olá, {{ authService.nome() }}! Esse é seu primeiro acesso. Crie uma senha nova
          para usar.
        </p>

        <form (ngSubmit)="salvar()" #f="ngForm">
          <label>
            Nova senha
            <input type="password" name="senha" [(ngModel)]="senha" autocomplete="new-password"
                   placeholder="Mínimo 8 caracteres" required minlength="8" [disabled]="salvando()" />
          </label>

          <label>
            Confirmar senha
            <input type="password" name="confirmarSenha" [(ngModel)]="confirmarSenha" autocomplete="new-password"
                   placeholder="Repita a senha" required [disabled]="salvando()" />
          </label>

          @if (erro()) {
            <div class="erro">
              <mat-icon>error_outline</mat-icon>
              <span>{{ erro() }}</span>
            </div>
          }

          <button type="submit" class="btn-entrar" [disabled]="salvando() || f.invalid">
            @if (salvando()) {
              <span>Salvando...</span>
            } @else {
              <span>Salvar e continuar</span>
              <mat-icon>arrow_forward</mat-icon>
            }
          </button>
        </form>
      </div>
    </div>
  `,
    styles: [`
    /* Mesmo padrão visual do login (protótipo de referência). */
    .login-wrapper {
      min-height: 100vh; width: 100%; box-sizing: border-box;
      background: var(--tms-bg-page);
      display: flex; align-items: center; justify-content: center;
      padding: 1.25rem; font-family: var(--sans);
    }
    .login-card {
      background: var(--tms-surface); width: 100%; max-width: 440px;
      border-radius: var(--raio); padding: 1.8rem 1.5rem 1.5rem;
      border: 1px solid var(--tms-border);
    }
    .card-icon {
      width: 56px; height: 56px; border-radius: var(--raio); background: var(--tms-primary-blue);
      display: flex; align-items: center; justify-content: center; margin: 0 auto 1rem;
      border-bottom: 4px solid var(--tms-accent);
      mat-icon { color: #fff; font-size: 28px; width: 28px; height: 28px; }
    }
    h1 { color: var(--tms-text-strong) !important; font-size: 1.4rem; font-weight: 750; text-align: center; margin: 0 0 .4rem; }
    .subtitle { color: var(--tms-text-secondary) !important; font-size: .9rem; text-align: center; margin: 0 0 1.4rem; line-height: 1.5; }
    label {
      display: flex; flex-direction: column; gap: .35rem;
      color: var(--tms-text-label); font-size: .9rem; font-weight: 700; margin-bottom: 1rem;
    }
    input {
      min-height: 48px; box-sizing: border-box; background: var(--tms-bg-page); border: 2px solid var(--tms-border);
      border-radius: var(--raio); padding: .4rem .9rem; color: var(--tms-text-body); font: inherit; font-size: 1rem; font-weight: 400;
      &:focus { outline: none; border-color: var(--tms-primary-blue); }
      &::placeholder { color: var(--tms-text-muted); }
      &:disabled { opacity: .6; }
    }
    .erro {
      display: flex; align-items: flex-start; gap: .5rem;
      background: var(--tms-danger-bg); border: 1px solid var(--tms-danger); border-left-width: 6px;
      border-radius: var(--raio); padding: .7rem .8rem; margin-bottom: 1rem;
      color: var(--tms-danger); font-size: .9rem;
      mat-icon { font-size: 18px; width: 18px; height: 18px; flex-shrink: 0; }
    }
    .btn-entrar {
      width: 100%; min-height: 48px; display: flex; align-items: center; justify-content: center; gap: .5rem;
      background: var(--tms-primary-blue); color: #fff; border: 2px solid var(--tms-primary-blue); border-radius: var(--raio);
      font: inherit; font-size: 1rem; font-weight: 700; cursor: pointer;
      mat-icon { font-size: 18px; width: 18px; height: 18px; }
      &:hover:not(:disabled) { background: var(--tms-text-strong); border-color: var(--tms-text-strong); }
      &:disabled { opacity: .55; cursor: not-allowed; }
    }
  `]
})
export class MotoristaPrimeiroAcessoComponent {
    senha = '';
    confirmarSenha = '';
    salvando = signal(false);
    erro = signal<string | null>(null);

    constructor(public authService: AuthService, private router: Router) {
        if (!this.authService.primeiroAcesso()) {
            this.router.navigate(['/motorista']);
        }
    }

    salvar(): void {
        if (this.senha.length < 8) {
            this.erro.set('A senha precisa ter no mínimo 8 caracteres.');
            return;
        }
        if (this.senha !== this.confirmarSenha) {
            this.erro.set('As senhas não coincidem.');
            return;
        }

        this.salvando.set(true);
        this.erro.set(null);

        this.authService.definirSenhaPrimeiroAcesso(this.senha).subscribe({
            next: () => {
                this.salvando.set(false);
                this.router.navigate(['/motorista']);
            },
            error: (err) => {
                this.salvando.set(false);
                this.erro.set(err?.error?.mensagem ?? 'Não foi possível salvar a senha. Tente novamente.');
            }
        });
    }
}
