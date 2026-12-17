import { Component, OnInit, signal, computed, ViewChild, ElementRef } from '@angular/core';
import { ConfirmService } from '../../../core/services/confirm.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { UsuarioService } from '../../../core/services/usuario.service';
import { usuario, RoleUsuario } from '../../../core/models/usuario.model';
import { AuthService } from '../../../core/services/auth.service';

const LOGIN_PROTEGIDO = 'godmin';

@Component({
    selector: 'app-usuarios',
    standalone: true,
    imports: [CommonModule, FormsModule, RouterLink, MatIconModule, MatButtonModule,
              MatSelectModule, MatInputModule, MatFormFieldModule,
              MatProgressSpinnerModule, MatSnackBarModule, MatTooltipModule],
    template: `
    <div class="page">
      <button class="voltar" routerLink="/home">
        <mat-icon>arrow_back</mat-icon> Voltar
      </button>

      <div class="page-header">
        <div>
          <h1>Usuários</h1>
        </div>
        @if (souSuperAdmin()) {
          <button mat-raised-button color="primary" (click)="abrirFormulario()">
            <mat-icon>person_add</mat-icon> Novo Usuário
          </button>
        }
      </div>

      @if (formularioAberto()) {
        <div class="form-card">
          <div class="form-card-header">
            <h3>{{ editando()?.id ? 'Editar' : 'Novo' }} Administrador</h3>
            <button mat-icon-button (click)="fecharFormulario()"><mat-icon>close</mat-icon></button>
          </div>
          <div class="form-grid">
            <mat-form-field appearance="outline">
              <mat-label>Login *</mat-label>
              <input matInput [(ngModel)]="form.login" [disabled]="!!editando()?.id"
                     name="novoUsuarioLogin" autocomplete="off"
                     placeholder="ex: gestor.frota">
            </mat-form-field>
            @if (!editando()?.id) {
              <mat-form-field appearance="outline">
                <mat-label>Senha *</mat-label>
                <input matInput type="password" [(ngModel)]="form.senha"
                       name="novoUsuarioSenha" autocomplete="new-password"
                       placeholder="mínimo 8 caracteres">
              </mat-form-field>
            }
            <mat-form-field appearance="outline">
              <mat-label>Nome *</mat-label>
              <input matInput [(ngModel)]="form.nome">
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Role *</mat-label>
              <mat-select [(ngModel)]="form.role">
                <mat-option value="ADMIN">Admin</mat-option>
                @if (souSuperAdmin()) {
                  <mat-option value="SUPER_ADMIN">Desenvolvedor</mat-option>
                }
                <mat-option value="SOLICITANTE">Solicitante</mat-option>
                <mat-option value="USUARIO_COMUM">Usuário Comum</mat-option>
              </mat-select>
            </mat-form-field>
          </div>
          <div class="form-actions">
            <button mat-button (click)="fecharFormulario()">Cancelar</button>
            <button mat-raised-button color="primary" (click)="salvar()" [disabled]="salvando()">
              {{ salvando() ? 'Salvando...' : 'Salvar' }}
            </button>
          </div>
        </div>
      }

      @if (redefinindoSenha()) {
        <div class="form-card">
          <div class="form-card-header">
            <h3>Redefinir senha — {{ redefinindoSenha()!.nome }}</h3>
            <button mat-icon-button (click)="redefinindoSenha.set(null)"><mat-icon>close</mat-icon></button>
          </div>
          <mat-form-field appearance="outline" style="width:280px">
            <mat-label>Nova senha *</mat-label>
            <input matInput type="password" [(ngModel)]="novaSenha"
                   name="novaSenhaAdmin" autocomplete="new-password"
                   placeholder="mínimo 8 caracteres">
          </mat-form-field>
          <div class="form-actions">
            <button mat-button (click)="redefinindoSenha.set(null)">Cancelar</button>
            <button mat-raised-button color="primary" (click)="confirmarRedefinirSenha()" [disabled]="salvando()">
              {{ salvando() ? 'Salvando...' : 'Redefinir' }}
            </button>
          </div>
        </div>
      }

      <div class="filter-bar">
        <mat-form-field appearance="outline" class="search-field">
          <mat-label>Buscar por nome ou usuário</mat-label>
          <mat-icon matPrefix>search</mat-icon>
          <input matInput [ngModel]="busca()" (ngModelChange)="busca.set($event)"
                 name="buscaUsuarios" autocomplete="off" placeholder="Ex: maria ou gestor.frota">
          @if (busca()) {
            <button matSuffix mat-icon-button type="button" aria-label="Limpar busca" (click)="busca.set('')">
              <mat-icon>close</mat-icon>
            </button>
          }
        </mat-form-field>

        <mat-form-field appearance="outline" class="filter-field">
          <mat-label>Filtrar por Role</mat-label>
          <mat-select [ngModel]="filtroRole()" (ngModelChange)="filtroRole.set($event)">
            <mat-option value="">Todas as roles</mat-option>
            <mat-option value="SUPER_ADMIN">Desenvolvedor</mat-option>
            <mat-option value="ADMIN">Admin</mat-option>
            <mat-option value="SOLICITANTE">Solicitante</mat-option>
            <mat-option value="USUARIO_COMUM">Usuário Comum</mat-option>
          </mat-select>
        </mat-form-field>
        @if (busca() || filtroRole()) {
          <button mat-button color="warn" class="btn-limpar-filtro" (click)="limparFiltros()">
            <mat-icon>clear</mat-icon> Limpar
          </button>
        }
        <span class="filter-contador">{{ usuariosFiltrados().length }} de {{ usuarios().length }} usuário(s)</span>
      </div>

      @if (carregando()) {
        <div class="loading"><mat-spinner diameter="40"/></div>
      } @else {
        <div class="table-container">
          <table>
            <thead>
              <tr>
                <th>Usuário</th>
                <th>Login</th>
                <th>Role</th>
                <th>Situação</th>
                <th>Ações</th>
              </tr>
            </thead>
            <tbody>
              @for (u of usuariosFiltrados(); track u.id) {
                <tr [class.inativo]="!u.ativo">
                  <td data-label="Usuário">
                    <div class="usuario-cell">
                      <div class="avatar" [class.super]="u.role === 'SUPER_ADMIN'">{{ u.nome[0] }}</div>
                      <strong>{{ u.nome }}</strong>
                    </div>
                  </td>
                  <td data-label="Login"><span class="login">&#64;{{ u.login }}</span></td>
                  <td data-label="Role">
                    <span class="role-chip" [class.super]="u.role === 'SUPER_ADMIN'">{{ roleLabel(u.role) }}</span>
                  </td>
                  <td data-label="Situação">
                    <div class="situacao-cell">
                      <span class="status-chip" [ngClass]="u.ativo ? 'chip-ativo' : 'chip-inativo'">
                        {{ u.ativo ? 'Ativo' : 'Desativado' }}
                      </span>
                      @if (u.contaAd) {
                        <span class="status-chip chip-ad" matTooltip="Autentica pelo Active Directory — cadastrado automaticamente no 1º login">AD</span>
                      }
                      @if (u.login === protegido) {
                        <span class="protegido-tag" matTooltip="Conta protegida: não pode ser desativada nem excluída"><mat-icon>lock</mat-icon> Protegida</span>
                      }
                    </div>
                  </td>
                  <td class="actions" data-label="Ações">
                    @if (souSuperAdmin() || u.role !== 'SUPER_ADMIN') {
                      <button mat-icon-button matTooltip="Editar" aria-label="Editar" (click)="abrirFormulario(u)">
                        <mat-icon>edit</mat-icon>
                      </button>
                    }
                    @if (souSuperAdmin()) {
                      @if (!u.contaAd) {
                        <button mat-icon-button matTooltip="Redefinir senha" aria-label="Redefinir senha" (click)="abrirRedefinirSenha(u)">
                          <mat-icon>key</mat-icon>
                        </button>
                      }
                      @if (u.login !== protegido) {
                        @if (u.ativo) {
                          <button mat-icon-button matTooltip="Desativar" aria-label="Desativar" color="warn" (click)="desativar(u)">
                            <mat-icon>block</mat-icon>
                          </button>
                        } @else {
                          <button mat-icon-button matTooltip="Ativar" aria-label="Ativar" color="primary" (click)="ativar(u)">
                            <mat-icon>check_circle</mat-icon>
                          </button>
                        }
                        <button mat-icon-button matTooltip="Excluir" aria-label="Excluir" color="warn" (click)="excluir(u)">
                          <mat-icon>delete</mat-icon>
                        </button>
                      }
                    }
                  </td>
                </tr>
              } @empty {
                <tr><td colspan="5" class="empty">{{ busca() || filtroRole() ? 'Nenhum usuário encontrado para estes filtros.' : 'Nenhum administrador local cadastrado ainda.' }}</td></tr>
              }
            </tbody>
          </table>
        </div>
      }
    </div>
  `,
    styles: [`
    .page { max-width: 1000px; margin: 0 auto; padding: 24px; }
    .voltar { display: flex; align-items: center; gap: 4px; background: none; border: none;
              color: var(--tms-text-secondary); font-size: 13px; cursor: pointer; padding: 6px 0; margin-bottom: 12px;
              mat-icon { font-size: 18px; width: 18px; height: 18px; }
              &:hover { color: var(--tms-primary-blue); } }
    .page-header { display: flex; justify-content: space-between; align-items: flex-start;
                   margin-bottom: 20px;
                   h1 { font-size: 24px; font-weight: 700; color: var(--tms-text-strong); margin: 0; }
                   p { color: var(--tms-text-secondary); margin: 4px 0 0; } }
    .form-card { background: var(--tms-surface); border: 1px solid var(--tms-border); border-radius: 12px; padding: 24px;
                 box-shadow: var(--tms-shadow-md); margin-bottom: 20px;
                 border-left: 4px solid var(--tms-primary-blue); }
    .form-card-header { display: flex; justify-content: space-between; align-items: center;
                        margin-bottom: 16px; h3 { font-size: 16px; font-weight: 600; color: var(--tms-text-strong); margin: 0; } }
    .form-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px,1fr)); gap: 12px; }
    .form-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 12px;
      button[mat-button] { color: var(--tms-text-strong) !important; } }
    .filter-bar { display: flex; align-items: center; gap: 12px; margin-bottom: 16px; flex-wrap: wrap; }
    .search-field { width: 340px; max-width: 100%;
      ::ng-deep .mat-mdc-form-field-subscript-wrapper { display: none; } }
    .filter-field { width: 220px;
      ::ng-deep .mat-mdc-form-field-subscript-wrapper { display: none; } }
    .btn-limpar-filtro { color: var(--tms-danger) !important; }
    .filter-contador { font-size: 12px; color: var(--tms-text-secondary); margin-left: auto; }
    .loading { display: grid; place-items: center; height: 200px; }

    /* LISTA */
    .table-container { background: var(--tms-surface); border: 1px solid var(--tms-border); border-radius: 12px; box-shadow: var(--tms-shadow-sm); overflow-x: auto; }
    table { width: 100%; border-collapse: collapse; background: var(--tms-surface);
      th { background: var(--tms-surface-alt); padding: 12px 16px; text-align: left; font-size: 12px; font-weight: 600; color: var(--tms-text-header-cell); text-transform: uppercase; }
      td { padding: 12px 16px; border-top: 1px solid var(--tms-border); font-size: 14px; color: var(--tms-text-body); vertical-align: middle; }
      td.empty { text-align: center; padding: 40px 16px; color: var(--tms-text-muted); }
      tr.inativo td:not(.actions) { opacity: .6; }
      .actions { white-space: nowrap;
        button { color: var(--tms-text-secondary); }
        button[color="primary"] { color: var(--tms-primary-blue) !important; }
        button[color="warn"] { color: var(--tms-danger) !important; }
      }
    }
    .usuario-cell { display: flex; align-items: center; gap: 12px;
      strong { color: var(--tms-text-strong); font-weight: 600; }
      .avatar { width: 36px; height: 36px; border-radius: 50%; background: var(--tms-primary-blue);
                color: var(--tms-text-on-primary); font-size: 16px; font-weight: 700;
                display: grid; place-items: center; flex-shrink: 0; text-transform: uppercase;
                &.super { background: var(--tms-amber); color: #1A1A2E; } } }
    .login { color: var(--tms-text-secondary); font-size: 13px; }
    .situacao-cell { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .role-chip { font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 12px; white-space: nowrap;
                 background: var(--tms-info-bg); color: var(--tms-info);
                 &.super { background: var(--tms-warning-bg); color: var(--tms-warning); } }
    .protegido-tag { display: flex; align-items: center; gap: 4px; font-size: 11px; color: var(--tms-text-muted);
                      mat-icon { font-size: 14px; width: 14px; height: 14px; } }
    .status-chip { font-size: 11px; font-weight: 600; padding: 3px 10px; border-radius: 10px; }
    .chip-ativo    { background: var(--tms-success-bg); color: var(--tms-success); }
    .chip-inativo  { background: var(--tms-danger-bg); color: var(--tms-danger); }
    .chip-ad       { background: var(--tms-purple-bg); color: var(--tms-purple); }

    /* Correções Modo Escuro Material (inputs/select ficavam ilegíveis) */
    ::ng-deep html.dark-theme {
      .mdc-text-field__input, .mat-mdc-input-element, .mat-mdc-select-value-text { color: #ffffff !important; color-scheme: dark !important; }
      .mdc-text-field__input::placeholder, .mat-mdc-input-element::placeholder { color: #9ca3af !important; -webkit-text-fill-color: #9ca3af !important; }
      .mat-mdc-select-arrow svg { fill: #ffffff !important; color: #ffffff !important; }
      .mat-mdc-select-arrow { color: #ffffff !important; }
    }

    /* Responsividade */
    @media (max-width: 768px) {
      .page-header { flex-direction: column; gap: 8px; }
      .form-grid { grid-template-columns: 1fr !important; }
      .form-card { padding: 16px; }
      .search-field, .filter-field { width: 100%; }
      .filter-contador { margin-left: 0; }

      /* cada linha da lista vira um cartão empilhado (sem rolagem horizontal), como em Veículos */
      .table-container { overflow-x: visible; border: none; background: transparent; box-shadow: none; }
      table thead { display: none; }
      table, table tbody, table tr, table td { display: block; width: 100%; }
      table tbody tr {
        border: 1px solid var(--tms-border); border-radius: 10px; margin-bottom: 12px;
        padding: 6px 14px; background: var(--tms-surface); box-shadow: var(--tms-shadow-sm);
      }
      /* o CSS global de tabelas fixa padding/overflow com !important: aqui é preciso sobrescrever para o cartão caber na tela */
      table { overflow: visible !important; }
      table tbody tr { box-sizing: border-box; }
      table td {
        display: flex; justify-content: space-between; align-items: center; gap: 12px;
        padding: 8px 0 !important; border: none; text-align: right; box-sizing: border-box; min-width: 0;
      }
      table td > * { min-width: 0; }
      .usuario-cell strong { overflow-wrap: anywhere; }
      .situacao-cell { justify-content: flex-end; }
      table td::before { content: attr(data-label); font-weight: 600; color: var(--tms-text-secondary, #64748b); text-align: left; }
      table td.actions { justify-content: flex-end; }
      table td[colspan] { justify-content: center; text-align: center; }
      table td[colspan]::before { content: ""; }
    }
    @media (max-width: 480px) {
      .page-header h1 { font-size: 20px; }
      .form-actions { flex-direction: column; }
      .form-actions button { width: 100%; }
    }
  `]})
export class UsuariosComponent implements OnInit {
    usuarios = signal<usuario[]>([]);
    carregando = signal(true);
    salvando = signal(false);
    formularioAberto = signal(false);
    editando = signal<usuario | null>(null);
    redefinindoSenha = signal<usuario | null>(null);

    /** Busca por nome ou login (sem diferenciar maiúsculas nem acentos) e filtro por role. */
    busca = signal('');
    filtroRole = signal<RoleUsuario | ''>('');
    usuariosFiltrados = computed(() => {
        const role = this.filtroRole();
        const termo = this.normalizar(this.busca()).replace(/^@/, '');
        return this.usuarios().filter(u =>
            (!role || u.role === role) &&
            (!termo || this.normalizar(u.nome).includes(termo) || this.normalizar(u.login).includes(termo)));
    });

    protegido = LOGIN_PROTEGIDO;
    novaSenha = '';
    form: Partial<usuario & { senha: string }> = {};

    constructor(
        private svc: UsuarioService,
        private snack: MatSnackBar,
        public authService: AuthService,
        private router: Router,
        private confirm: ConfirmService
    ) {}

    ngOnInit(): void { this.carregar(); }

    /** ADMIN vê a tela, mas só pode editar role entre Admin/Solicitante/Usuário Comum
     *  — sem conceder nem mexer em Super Admin (reforçado também no backend). */
    souSuperAdmin(): boolean {
        return this.authService.role() === 'SUPER_ADMIN';
    }

    limparFiltros(): void {
        this.busca.set('');
        this.filtroRole.set('');
    }

    /** Minúsculas e sem acentos: "jose" encontra "José". */
    private normalizar(texto: string | null | undefined): string {
        return (texto ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    }

    carregar(): void {
        this.carregando.set(true);
        this.svc.listar().subscribe({
            next: (lista) => { this.usuarios.set(lista); this.carregando.set(false); },
            error: () => { this.carregando.set(false); }
        });
    }

    abrirFormulario(usuario?: usuario): void {
        this.editando.set(usuario ?? null);
        this.form = usuario
            ? { login: usuario.login, nome: usuario.nome, role: usuario.role }
            : { role: 'ADMIN' as RoleUsuario };
        
        this.formularioAberto.set(true);
        
        // Faz a rolagem suave até o topo da página onde o formulário é exibido
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    roleLabel(role: string): string {
        const map: Record<string, string> = {
            'SUPER_ADMIN': 'Desenvolvedor',
            'ADMIN': 'Admin',
            'SOLICITANTE': 'Solicitante',
            'USUARIO_COMUM': 'Usuário Comum'
        };
        return map[role] ?? role;
    }

    fecharFormulario(): void {
        this.formularioAberto.set(false);
        this.editando.set(null);
        this.form = {};
    }

    salvar(): void {
        if (!this.form.nome || !this.form.role) return;

        this.salvando.set(true);
        const editando = this.editando();

        const acao = editando?.id
            ? this.svc.atualizar(editando.id, { nome: this.form.nome!, role: this.form.role! })
            : this.svc.criar({
                  login: this.form.login ?? '',
                  senha: this.form.senha ?? '',
                  nome: this.form.nome!,
                  role: this.form.role!
              });

        acao.subscribe({
            next: () => {
                this.snack.open('Salvo com sucesso!', '', { duration: 3000 });
                this.salvando.set(false);
                this.fecharFormulario();
                this.carregar();
            },
            error: (e) => {
                this.snack.open(e.error?.mensagem ?? 'Erro ao salvar.', '', { duration: 4000 });
                this.salvando.set(false);
            }
        });
    }

    abrirRedefinirSenha(usuario: usuario): void {
        this.redefinindoSenha.set(usuario);
        this.novaSenha = '';
        
        // Opcional: rolar suavemente para o topo ao redefinir a senha também
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    confirmarRedefinirSenha(): void {
        const usuario = this.redefinindoSenha();
        if (!usuario?.id || !this.novaSenha) return;

        this.salvando.set(true);
        this.svc.redefinirSenha(usuario.id, this.novaSenha).subscribe({
            next: () => {
                this.snack.open('Senha redefinida com sucesso!', '', { duration: 3000 });
                this.salvando.set(false);
                this.redefinindoSenha.set(null);
            },
            error: (e) => {
                this.snack.open(e.error?.mensagem ?? 'Erro ao redefinir senha.', '', { duration: 4000 });
                this.salvando.set(false);
            }
        });
    }

    ativar(usuario: usuario): void {
        if (!usuario.id) return;
        this.svc.ativar(usuario.id).subscribe({
            next: () => { this.snack.open('Usuário ativado.', '', { duration: 3000 }); this.carregar(); },
            error: (e) => this.snack.open(e.error?.mensagem ?? 'Erro ao ativar.', '', { duration: 4000 })
        });
    }

    desativar(usuario: usuario): void {
        if (!usuario.id) return;
        this.svc.desativar(usuario.id).subscribe({
            next: () => { this.snack.open('Usuário desativado.', '', { duration: 3000 }); this.carregar(); },
            error: (e) => this.snack.open(e.error?.mensagem ?? 'Erro ao desativar.', '', { duration: 4000 })
        });
    }

    async excluir(usuario: usuario): Promise<void> {
        if (!usuario.id) return;
        if (!await this.confirm.ask({
            titulo: 'Excluir administrador',
            mensagem: `Excluir o admin "${usuario.nome}"? Essa ação não pode ser desfeita.`,
            textoConfirmar: 'Excluir',
            perigo: true,
        })) return;

        this.svc.deletar(usuario.id).subscribe({
            next: () => { this.snack.open('Usuário excluído.', '', { duration: 3000 }); this.carregar(); },
            error: (e) => this.snack.open(e.error?.mensagem ?? 'Erro ao excluir.', '', { duration: 4000 })
        });
    }
}