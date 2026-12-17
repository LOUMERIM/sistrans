import { Component } from '@angular/core';
import { Router, RouterOutlet, RouterLinkActive, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { NgIf } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-solicitante-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatIconModule, MatButtonModule, NgIf],
  template: `
    <div class="layout">

      <!-- TOPBAR MOBILE -->
      <header class="topbar">
        <div class="topbar-brand">
          <img class="brand-logo" src="assets/images/logo.svg" alt="" />
          <span>Sis<b>Tran</b></span>
        </div>
        <div class="topbar-user">
          <mat-icon>account_circle</mat-icon>
          <span>{{ authService.nome() }}</span>
        </div>
      </header>

      <div class="body">
        <!-- SIDE NAV (desktop) -->
        <aside class="side-nav">
          <a routerLink="/solicitante/solicitacoes" routerLinkActive="active" class="nav-btn">
            <mat-icon>list_alt</mat-icon>
            <span>Minhas Solicitações</span>
          </a>
          <a routerLink="/solicitante/nova" routerLinkActive="active" class="nav-btn"
             *ngIf="authService.podeSolicitarViagem()">
            <mat-icon>add_location_alt</mat-icon>
            <span>Nova Solicitação</span>
          </a>
          <button class="nav-btn" (click)="sair()">
            <mat-icon>logout</mat-icon>
            <span>Sair</span>
          </button>
        </aside>

        <!-- CONTEÚDO -->
        <main class="content">
          <router-outlet />
        </main>
      </div>

      <!-- BOTTOM NAV (mobile) -->
      <nav class="bottom-nav">
        <a routerLink="/solicitante/solicitacoes" routerLinkActive="active" class="nav-btn">
          <mat-icon>list_alt</mat-icon>
          <span>Minhas Solicitações</span>
        </a>
        <a routerLink="/solicitante/nova" routerLinkActive="active" class="nav-btn"
           *ngIf="authService.podeSolicitarViagem()">
          <mat-icon>add_location_alt</mat-icon>
          <span>Nova Solicitação</span>
        </a>
        <button class="nav-btn" (click)="sair()">
          <mat-icon>logout</mat-icon>
          <span>Sair</span>
        </button>
      </nav>
    </div>
  `,
  styles: [`
    .layout { display: flex; flex-direction: column; height: 100vh; background: var(--tms-bg-page); }

    .topbar {
      height: 56px; 
      background: var(--tms-surface); color: var(--tms-text-strong); border-bottom: 1px solid var(--tms-border);
      display: flex; align-items: center; justify-content: space-between;
      padding: 0 16px; flex-shrink: 0;
      .topbar-brand { display: flex; align-items: center; gap: 8px;
                      .brand-logo { width: 30px; height: 30px; } span { font-size: 18px; font-weight: 800; } b { color: var(--tms-amber); } }
      .topbar-user  { display: flex; align-items: center; gap: 6px;
                      font-size: 14px; opacity: .9; }
    }

    .body { flex: 1; display: flex; min-height: 0; }
    .content { flex: 1; overflow-y: auto; padding: 16px; }

    /* SIDE NAV — só aparece em telas de PC (ver media query abaixo) */
    .side-nav {
      display: none;
      flex-direction: column; gap: 4px;
      width: 220px; flex-shrink: 0;
      background: white; border-right: 1px solid #E0E0E0;
      padding: 16px 10px; overflow-y: auto;
      .nav-btn {
        flex-direction: row; justify-content: flex-start; gap: 12px;
        padding: 10px 12px; border-radius: 8px; font-size: 14px;
        mat-icon { font-size: 20px; width: 20px; height: 20px; }
        &:hover { background: #f1f5f9; }
        &.active { background: #1F3A5F; color: white;
          mat-icon { color: white; } }
      }
    }

    .bottom-nav {
      display: flex; background: white; border-top: 1px solid #E0E0E0;
      flex-shrink: 0; padding-bottom: env(safe-area-inset-bottom, 0);
    }
    .nav-btn {
      flex: 1; display: flex; flex-direction: column; align-items: center;
      padding: 10px 4px; background: none; border: none; cursor: pointer;
      color: #9E9E9E; font-size: 11px; gap: 3px; text-decoration: none;
      mat-icon { font-size: 22px; width: 22px; height: 22px; }
      &.active { color: #1F3A5F; }
      &:hover   { color: #1F3A5F; background: #f1f5f9; }
    }

    @media (max-width: 480px) {
      .nav-btn { font-size: 10px; mat-icon { font-size: 20px; } }
      .topbar-brand span { font-size: 16px; }
    }

    /* DESKTOP: abas lateralizadas à esquerda, sem barra inferior */
    @media (min-width: 768px) {
      .side-nav { display: flex; }
      .bottom-nav { display: none; }
      .content { padding: 24px; }
    }
  `]})
export class SolicitanteLayoutComponent {
  constructor(private router: Router, public authService: AuthService) {}
  sair(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}