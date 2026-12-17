import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { SolicitacaoService } from '../../../core/services/solicitacao.service';
import { SolicitacaoViagem, StatusSolicitacao } from '../../../core/models/solicitacao.model';

@Component({
  selector: 'app-solicitacoes',
  standalone: true,
  imports: [
    CommonModule, FormsModule, MatIconModule, MatButtonModule,
    MatFormFieldModule, MatInputModule, MatSelectModule,
    MatProgressSpinnerModule, MatSnackBarModule
  ],
  template: `
    <div class="page-header">
      <div>
        <h1>Solicitações de Viagem</h1>
        <p>Avalie os pedidos dos solicitantes — aceite para gerar viagem ou recuse com motivo.</p>
      </div>
    </div>

    <!-- BARRA DE FILTROS COMPLETOS -->
    <div class="filter-card">
      <div class="filter-header">
        <mat-icon>filter_list</mat-icon> Filtros Avançados
      </div>
      
      <div class="filter-bar">
        <mat-form-field appearance="outline" class="filter-field" style="flex: 1 1 250px;">
          <mat-label>Buscar (Solicitante, Rota, Obs)</mat-label>
          <input matInput [ngModel]="filtroBusca()" (ngModelChange)="filtroBusca.set($event)" placeholder="Ex: Maria, Campinas...">
        </mat-form-field>

        <mat-form-field appearance="outline" class="filter-field small">
          <mat-label>Data da Viagem (Início)</mat-label>
          <input matInput type="date" [ngModel]="filtroDataInicio()" (ngModelChange)="filtroDataInicio.set($event)">
        </mat-form-field>

        <mat-form-field appearance="outline" class="filter-field small">
          <mat-label>Data da Viagem (Fim)</mat-label>
          <input matInput type="date" [ngModel]="filtroDataFim()" (ngModelChange)="filtroDataFim.set($event)">
        </mat-form-field>

        <mat-form-field appearance="outline" class="filter-field small">
          <mat-label>Status</mat-label>
          <mat-select [ngModel]="filtroStatus()" (ngModelChange)="filtroStatus.set($event)">
            <mat-option value="">Todos</mat-option>
            <mat-option value="PENDENTE">Pendente</mat-option>
            <mat-option value="EDITADA_PENDENTE">Edição Pendente</mat-option>
            <mat-option value="ACEITA">Aceita</mat-option>
            <mat-option value="RECUSADA">Recusada</mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" class="filter-field small">
          <mat-label>Tipo</mat-label>
          <mat-select [ngModel]="filtroTipo()" (ngModelChange)="filtroTipo.set($event)">
            <mat-option value="">Todos</mat-option>
            <mat-option value="CARGA">Carga</mat-option>
            <mat-option value="PASSAGEIRO">Passageiro</mat-option>
            <mat-option value="MISTO">Misto</mat-option>
          </mat-select>
        </mat-form-field>

        @if (temFiltroAtivo()) {
          <button mat-button color="warn" class="clear-btn" (click)="limparFiltros()">
            <mat-icon>clear</mat-icon> Limpar
          </button>
        }
      </div>
    </div>

    @if (carregando()) {
      <div class="loading"><mat-spinner diameter="40"/></div>
    } @else {
      <div class="cards-grid">
        @for (s of solicitacoesFiltradas(); track s.id) {
          <div class="solicitacao-card" [ngClass]="s.status">
            <div class="card-top">
              <div class="card-info">
                <h3>{{ s.descricaoOrigem }} → {{ s.descricaoDestino }}</h3>
                <span class="sub">Solicitado por {{ s.solicitanteNome }}</span>
              </div>
              <span class="status-chip" [ngClass]="s.status">
                {{ statusLabel(s.status!) }}
              </span>
            </div>

            <div class="card-details">
              <div class="detail"><mat-icon>category</mat-icon> {{ tipoUsoLabel(s.tipoUso) }}</div>
              <div class="detail"><mat-icon>{{ s.tipoTrajeto === 'URBANA' ? 'location_city' : 'map' }}</mat-icon> {{ tipoTrajetoLabel(s.tipoTrajeto) }}</div>
              @if (s.qtdPassageiros) {
                <div class="detail"><mat-icon>groups</mat-icon> {{ s.qtdPassageiros }} passageiro(s)</div>
              }
              @if (s.kgCarga) {
                <div class="detail"><mat-icon>scale</mat-icon> {{ s.kgCarga }} kg</div>
              }
              <div class="detail"><mat-icon>event</mat-icon> {{ s.dataViagem | date:'dd/MM/yyyy' }}</div>
              <div class="detail"><mat-icon>schedule</mat-icon> Pedida em {{ s.createdAt | date:'dd/MM HH:mm' }}</div>
            </div>

            @if (s.conduzidoPeloSolicitante) {
              <div class="conducao-box">
                <mat-icon>drive_eta</mat-icon>
                <span>O próprio solicitante vai dirigir — Documento SEI: <strong>{{ s.documentoSei }}</strong></span>
              </div>
            }

            @if (s.observacoes) {
              <div class="obs-box">
                <mat-icon>notes</mat-icon>
                <span>{{ s.observacoes }}</span>
              </div>
            }

            @if (s.paradas && s.paradas.length > 0) {
              <div class="paradas-box">
                <div class="paradas-title">
                  <mat-icon>add_road</mat-icon>
                  <span>Paradas ({{ s.paradas.length }})</span>
                </div>
                <div class="paradas-chips">
                  @for (p of s.paradas; track p.id) {
                    <span class="parada-chip">
                      <span class="parada-num">{{ p.ordem }}</span>
                      {{ p.descricao }}
                    </span>
                  }
                </div>
              </div>
            }

            @if (s.status === 'ACEITA' && s.tarefaId) {
              <div class="info-box aceita">
                <mat-icon>check_circle</mat-icon>
                <span>Aceita — tarefa #{{ s.tarefaId }} foi criada.</span>
              </div>
            }
            @if (s.status === 'RECUSADA') {
              <div class="info-box recusada">
                <mat-icon>warning</mat-icon>
                <span>Recusada{{ s.comentarioRecusa ? ': ' + s.comentarioRecusa : '' }}</span>
              </div>
            }
            @if (s.status === 'EDITADA_PENDENTE') {
              <div class="info-box editada">
                <mat-icon>edit</mat-icon>
                <span>Edição pendente — solicitante alterou dados, aguardando reavaliação.</span>
              </div>
            }

            @if (s.status === 'PENDENTE' || s.status === 'EDITADA_PENDENTE') {
              <div class="card-actions">
                <button mat-raised-button color="primary" (click)="aceitar(s)">
                  <mat-icon>check</mat-icon> Aceitar
                </button>
                <button mat-stroked-button color="warn" (click)="abrirRecusar(s)">
                  <mat-icon>block</mat-icon> Recusar
                </button>
              </div>
            }
          </div>
        } @empty {
          <div class="empty-state">
            <mat-icon>inbox</mat-icon>
            <p>Nenhuma solicitação encontrada para estes filtros</p>
          </div>
        }
      </div>
    }

    <!-- MODAL DE RECUSA -->
    @if (recusando()) {
      <div class="modal-backdrop" (click)="fecharRecusar()">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="modal-header danger">
            <h3>Confirmar recusa da solicitação</h3>
            <button mat-icon-button (click)="fecharRecusar()"><mat-icon>close</mat-icon></button>
          </div>
          <div class="modal-body">
            <p class="modal-rota">
              <strong>{{ recusando()!.descricaoOrigem }}</strong>
              <mat-icon>arrow_forward</mat-icon>
              <strong>{{ recusando()!.descricaoDestino }}</strong>
            </p>
            <mat-form-field appearance="outline" style="width:100%">
              <mat-label>Comentário sobre a recusa (opcional)</mat-label>
              <textarea matInput rows="4" [(ngModel)]="comentarioRecusa"
                        placeholder="Ex: veículo indisponível para a data solicitada..."></textarea>
              <mat-hint>O solicitante verá este comentário ao clicar na solicitação recusada.</mat-hint>
            </mat-form-field>
          </div>
          <div class="modal-footer">
            <button mat-stroked-button (click)="fecharRecusar()">Cancelar</button>
            <button mat-raised-button color="warn" (click)="confirmarRecusa()" [disabled]="salvando()">
              {{ salvando() ? '...' : 'Confirmar Recusa' }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
  styles: [`
    .page-header { margin-bottom: 20px;
      h1 { font-size: 24px; font-weight: 700; color: var(--tms-text-strong); } 
      p { color: var(--tms-text-secondary); margin-top: 4px; } 
    }
    
    /* BARRA DE FILTROS AVANÇADOS */
    .filter-card {
      background: var(--tms-surface); border-radius: 12px; margin-bottom: 20px;
      border: 1px solid var(--tms-border); box-shadow: var(--tms-shadow-sm); overflow: hidden;
    }
    .filter-header {
      background: var(--tms-surface-alt); padding: 12px 16px; font-size: 13px; font-weight: 700;
      color: var(--tms-text-label); display: flex; align-items: center; gap: 8px; text-transform: uppercase;
      border-bottom: 1px solid var(--tms-border);
      mat-icon { font-size: 18px; width: 18px; height: 18px; color: var(--tms-text-muted); }
    }
    .filter-bar { display: flex; gap: 12px; flex-wrap: wrap; align-items: center; padding: 16px; }
    .filter-field { flex: 1 1 160px; min-width: 140px; }
    .filter-field.small { flex: 1 1 120px; min-width: 100px; }
    ::ng-deep .filter-bar .mat-mdc-form-field-subscript-wrapper { display: none !important; }
    .clear-btn { margin-left: auto; }

    .loading { display: grid; place-items: center; height: 200px; }
    .cards-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(380px,1fr)); gap: 16px; }

    .solicitacao-card {
      background: var(--tms-surface); border-radius: 12px; padding: 20px;
      box-shadow: var(--tms-shadow-md); border: 1px solid var(--tms-border);
      border-left: 4px solid var(--tms-primary-blue);
      &.PENDENTE           { border-left-color: var(--tms-primary-blue); }
      &.EDITADA_PENDENTE   { border-left-color: var(--tms-warning); }
      &.ACEITA             { border-left-color: var(--tms-success); opacity: .85; }
      &.RECUSADA           { border-left-color: var(--tms-danger); opacity: .85; }
    }

    .card-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; gap: 8px;
      .card-info { flex: 1;
        h3 { font-size: 15px; font-weight: 700; color: var(--tms-text-strong); margin: 0 0 4px; }
        .sub { font-size: 12px; color: var(--tms-text-secondary); }
      }
    }
    
    .status-chip {
      font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 12px; text-transform: uppercase; white-space: nowrap;
      &.PENDENTE           { background: var(--tms-info-bg); color: var(--tms-info); }
      &.EDITADA_PENDENTE   { background: var(--tms-warning-bg); color: var(--tms-warning); }
      &.ACEITA             { background: var(--tms-success-bg); color: var(--tms-success); }
      &.RECUSADA           { background: var(--tms-danger-bg); color: var(--tms-danger); }
    }

    .card-details {
      display: grid; grid-template-columns: repeat(auto-fill, minmax(140px,1fr)); gap: 8px; margin-bottom: 12px;
      .detail { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--tms-text-secondary);
                mat-icon { font-size: 15px; width: 15px; height: 15px; color: var(--tms-text-muted); } }
    }

    .conducao-box {
      display: flex; gap: 8px; align-items: center;
      background: var(--tms-info-bg); border: 1px solid var(--tms-info); border-radius: 8px;
      padding: 8px 12px; margin-bottom: 12px;
      mat-icon { color: var(--tms-info); font-size: 18px; width: 18px; height: 18px; flex-shrink: 0; }
      span { font-size: 12.5px; color: var(--tms-info); line-height: 1.4; }
    }

    .paradas-box {
      margin-bottom: 10px;
      padding: 8px 10px;
      background: #FAFAFC;
      border: 1px dashed #E8E8F0;
      border-radius: 8px;
    }
    .paradas-title {
      display: flex; align-items: center; gap: 6px;
      font-size: 11px; font-weight: 700; color: #7B1FA2; text-transform: uppercase; letter-spacing: 0.5px;
      margin-bottom: 6px;
      mat-icon { font-size: 14px; width: 14px; height: 14px; }
    }
    .paradas-chips { display: flex; flex-wrap: wrap; gap: 6px; }
    .parada-chip {
      display: inline-flex; align-items: center; gap: 4px;
      background: white; border: 1px solid #E0E0E8; border-radius: 14px;
      padding: 3px 10px 3px 4px; font-size: 11px; color: #1A1A2E;
    }
    .parada-num {
      width: 18px; height: 18px; border-radius: 50%; background: #7B1FA2; color: white;
      font-size: 10px; font-weight: 700; display: flex; align-items: center; justify-content: center;
    }
    .obs-box {
      display: flex; gap: 8px; align-items: flex-start;
      background: var(--tms-surface-subtle); border: 1px solid var(--tms-border); border-radius: 8px; padding: 8px 12px; margin-bottom: 12px;
      mat-icon { color: var(--tms-text-secondary); font-size: 16px; width: 16px; height: 16px; }
      span { font-size: 12px; color: var(--tms-text-secondary); font-style: italic; line-height: 1.4; }
    }

    .info-box {
      display: flex; gap: 8px; align-items: center; border-radius: 8px; padding: 10px 12px; margin-bottom: 12px;
      mat-icon { font-size: 18px; width: 18px; height: 18px; }
      &.aceita   { background: var(--tms-success-bg); mat-icon, span { color: var(--tms-success); } }
      &.recusada { background: var(--tms-danger-bg); mat-icon, span { color: var(--tms-danger); } }
      &.editada  { background: var(--tms-warning-bg); mat-icon, span { color: var(--tms-warning); } }
      span { font-size: 13px; }
    }

    .card-actions { 
      display: flex; gap: 8px; 
      button[color="primary"] { background-color: var(--tms-primary-blue) !important; color: #ffffff !important; }
      button[color="warn"] { 
        background: transparent !important; 
        border-color: var(--tms-danger) !important; 
        color: var(--tms-danger) !important; 
      }
      button[color="warn"]:hover { background: var(--tms-danger-bg) !important; }
    }

    .empty-state { grid-column: 1/-1; text-align: center; padding: 48px; color: var(--tms-text-muted);
      mat-icon { font-size: 48px; width: 48px; height: 48px; display: block; margin: 0 auto 12px; }
      p { font-size: 15px; }
    }

    /* MODAL */
    .modal-backdrop {
      position: fixed; inset: 0; background: var(--tms-modal-backdrop); backdrop-filter: blur(2px);
      display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 16px;
    }
    .modal-card {
      background: var(--tms-surface); color: var(--tms-text-body); border: 1px solid var(--tms-border);
      border-radius: 12px; max-width: 500px; width: 100%;
      box-shadow: var(--tms-shadow-lg); overflow: hidden;
    }
    .modal-header {
      display: flex; justify-content: space-between; align-items: center;
      padding: 16px 20px; border-bottom: 1px solid var(--tms-border); background: var(--tms-surface);
      &.danger h3 { color: var(--tms-danger); }
      h3 { font-size: 16px; font-weight: 700; margin: 0; color: var(--tms-text-strong); }
      button mat-icon { color: var(--tms-text-muted); }
    }
    .modal-body { padding: 20px;
      .modal-rota { display: flex; align-items: center; gap: 8px; margin: 0 0 16px; color: var(--tms-text-strong);
                    mat-icon { color: var(--tms-text-secondary); } }
    }
    .modal-footer {
      padding: 12px 20px; border-top: 1px solid var(--tms-border); background: var(--tms-surface);
      display: flex; justify-content: flex-end; gap: 8px;
      button[mat-stroked-button] { color: var(--tms-text-strong) !important; border-color: var(--tms-border) !important; }
      button[color="warn"] { background-color: var(--tms-danger) !important; color: #ffffff !important; }
    }

    /* Correções Modo Escuro Material */
    ::ng-deep html.dark-theme {
      .mdc-text-field__input, .mat-mdc-input-element, .mat-mdc-select-value-text { color: #ffffff !important; color-scheme: dark !important; }
      .mdc-text-field__input::placeholder, .mat-mdc-input-element::placeholder { color: #9ca3af !important; -webkit-text-fill-color: #9ca3af !important; }
      .mat-mdc-select-arrow svg { fill: #ffffff !important; color: #ffffff !important; }
      .mat-mdc-select-arrow { color: #ffffff !important; }
      input[type="date"]::-webkit-calendar-picker-indicator { filter: invert(1); opacity: 0.7; }
    }

    /* Responsividade */
    @media (max-width: 768px) {
      .page-header { flex-direction: column; gap: 8px; }
      .cards-grid { grid-template-columns: 1fr !important; }
      .filter-bar { flex-wrap: wrap; }
      .filter-field { width: 100%; }
      .card-details { grid-template-columns: 1fr !important; }
    }
  `]
})
export class SolicitacoesComponent implements OnInit {
  carregando = signal(true);
  salvando = signal(false);
  
  // Lista Original da API
  solicitacoes = signal<SolicitacaoViagem[]>([]);

  // Sinais de Filtro
  filtroBusca = signal<string>('');
  filtroDataInicio = signal<string>('');
  filtroDataFim = signal<string>('');
  filtroTipo = signal<string>('');
  filtroStatus = signal<string>('');

  recusando = signal<SolicitacaoViagem | null>(null);
  comentarioRecusa = '';

  constructor(
    private svc: SolicitacaoService,
    private router: Router,
    private snack: MatSnackBar
  ) {}

  ngOnInit(): void { this.carregar(); }

  carregar(): void {
    this.carregando.set(true);
    // Trazemos todas as solicitações, o `computed` cuida da filtragem local
    this.svc.listar().subscribe({
      next: lista => { this.solicitacoes.set(lista); this.carregando.set(false); },
      error: () => { this.solicitacoes.set([]); this.carregando.set(false); }
    });
  }

  // ── COMPUTEDS REATIVOS (Aplicam os filtros instantaneamente) ──
  temFiltroAtivo = computed(() => {
    return !!(this.filtroBusca() || this.filtroDataInicio() || this.filtroDataFim() || 
              this.filtroStatus() || this.filtroTipo());
  });

  solicitacoesFiltradas = computed(() => {
    const busca = this.filtroBusca().toLowerCase();
    const inicio = this.filtroDataInicio();
    const fim = this.filtroDataFim();
    const status = this.filtroStatus();
    const tipo = this.filtroTipo();

    return this.solicitacoes().filter(s => {
      if (status && s.status !== status) return false;
      if (tipo && s.tipoUso !== tipo) return false;

      // Filtro de Data baseado na Data da Viagem
      if (inicio || fim) {
        const dataRef = s.dataViagem ? s.dataViagem.split('T')[0] : null;
        if (!dataRef) return false;
        if (inicio && dataRef < inicio) return false;
        if (fim && dataRef > fim + 'T23:59:59') return false;
      }

      // Busca Livre (Nome do Solicitante, Origem, Destino ou Observações)
      if (busca) {
        const nome = (s.solicitanteNome || '').toLowerCase();
        const origem = (s.descricaoOrigem || '').toLowerCase();
        const destino = (s.descricaoDestino || '').toLowerCase();
        const obs = (s.observacoes || '').toLowerCase();

        if (!nome.includes(busca) && !origem.includes(busca) && 
            !destino.includes(busca) && !obs.includes(busca)) {
          return false;
        }
      }

      return true;
    });
  });

  limparFiltros(): void {
    this.filtroBusca.set('');
    this.filtroDataInicio.set('');
    this.filtroDataFim.set('');
    this.filtroTipo.set('');
    this.filtroStatus.set('');
  }

  aceitar(s: SolicitacaoViagem): void {
    if (!s.id) return;
    this.svc.aceitar(s.id).subscribe({
      next: (solicitacaoAceita) => {
        if (s.status === 'EDITADA_PENDENTE' && solicitacaoAceita.tarefaId) {
          this.snack.open(`Edição aceita! Atualizando tarefa #${solicitacaoAceita.tarefaId}.`, '', { duration: 4000 });
          this.router.navigate(['/admin/tarefas'], {
            queryParams: { editarTarefaId: solicitacaoAceita.tarefaId, solicitacaoId: s.id }
          });
        } else {
          this.snack.open('Solicitação aceita! Complete os dados da viagem.', '', { duration: 4000 });
          this.router.navigate(['/admin/tarefas'], {
            queryParams: { novo: 1, solicitacaoId: s.id }
          });
        }
      },
      error: (e) => this.snack.open(e?.error?.mensagem ?? 'Erro ao aceitar solicitação.', '', { duration: 5000 })
    });
  }

  abrirRecusar(s: SolicitacaoViagem): void {
    this.recusando.set(s);
    this.comentarioRecusa = '';
  }
  
  fecharRecusar(): void {
    this.recusando.set(null);
    this.comentarioRecusa = '';
  }
  
  confirmarRecusa(): void {
    const s = this.recusando();
    if (!s?.id) return;
    this.salvando.set(true);
    this.svc.recusar(s.id, this.comentarioRecusa).subscribe({
      next: () => {
        this.salvando.set(false);
        this.snack.open('Solicitação recusada.', '', { duration: 3000 });
        this.fecharRecusar();
        this.carregar();
      },
      error: (e) => {
        this.salvando.set(false);
        this.snack.open(e?.error?.mensagem ?? 'Erro ao recusar.', '', { duration: 5000 });
      }
    });
  }

  statusLabel(s: StatusSolicitacao): string {
    return {
      PENDENTE: 'Pendente',
      EDITADA_PENDENTE: 'Edição Pendente',
      ACEITA: 'Aceita',
      RECUSADA: 'Recusada'
    }[s];
  }
  
  tipoUsoLabel(t: string): string {
    return { CARGA: 'Carga', PASSAGEIRO: 'Passageiro', MISTO: 'Misto' }[t] ?? t;
  }
  tipoTrajetoLabel(t?: string): string {
    return { URBANA: 'Urbana', INTERMUNICIPAL: 'Intermunicipal' }[t ?? ''] ?? t ?? '';
  }
}
