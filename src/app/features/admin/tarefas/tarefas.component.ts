import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatSelectModule } from '@angular/material/select';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatAutocompleteModule, MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { Subject, of } from 'rxjs';
import { debounceTime, distinctUntilChanged, switchMap, catchError } from 'rxjs/operators';
import { GeoService, EnderecoSugestao } from '../../../core/services/geo.service';
import { SugestaoEnderecoComponent } from '../../../shared/components/sugestao-endereco/sugestao-endereco.component';
import { TarefaService } from '../../../core/services/tarefa.service';
import { VeiculoService } from '../../../core/services/veiculo.service';
import { MotoristaService } from '../../../core/services/motorista.service';
import { SolicitacaoService } from '../../../core/services/solicitacao.service';
import { SolicitacaoViagem } from '../../../core/models/solicitacao.model';
import { Tarefa, StatusTarefa, TipoUso } from '../../../core/models/tarefa.model';
import { Veiculo } from '../../../core/models/veiculo.model';
import { Motorista } from '../../../core/models/motorista.model';

type PainelAtivo = 'nova' | 'concluir' | 'cancelar' | 'motorista' | null;

@Component({
  selector: 'app-tarefas',
  standalone: true,
  imports: [SugestaoEnderecoComponent, 
    CommonModule, FormsModule, MatIconModule, MatButtonModule,
    MatSelectModule, MatInputModule, MatFormFieldModule,
    MatProgressSpinnerModule, MatSnackBarModule, MatTooltipModule,
    MatAutocompleteModule
  ],
  template: `
    <div class="page-header">
      <div>
        <h1>Viagens</h1>
        <p>Crie, acompanhe e gerencie as rotas e viagens</p>
      </div>
      <button mat-raised-button color="primary" (click)="abrirPainel('nova')">
        <mat-icon>add</mat-icon> Nova Viagem
      </button>
    </div>

    <!-- BARRA DE FILTROS COMPLETOS -->
    <div class="filter-card">
      <div class="filter-header">
        <mat-icon>filter_list</mat-icon> Filtros Avançados
      </div>
      
      <div class="filter-bar">
        <mat-form-field appearance="outline" class="filter-field" style="flex: 1 1 250px;">
          <mat-label>Buscar (Rota, Placa, Motorista)</mat-label>
          <input matInput [ngModel]="filtroBusca()" (ngModelChange)="filtroBusca.set($event)" placeholder="Ex: Campinas, BRA2E19...">
        </mat-form-field>

        <mat-form-field appearance="outline" class="filter-field small">
          <mat-label>Data Inicial</mat-label>
          <input matInput type="date" [ngModel]="filtroDataInicio()" (ngModelChange)="filtroDataInicio.set($event)">
        </mat-form-field>

        <mat-form-field appearance="outline" class="filter-field small">
          <mat-label>Data Final</mat-label>
          <input matInput type="date" [ngModel]="filtroDataFim()" (ngModelChange)="filtroDataFim.set($event)">
        </mat-form-field>

        <mat-form-field appearance="outline" class="filter-field small">
          <mat-label>Status</mat-label>
          <mat-select [ngModel]="filtroStatus()" (ngModelChange)="filtroStatus.set($event)">
            <mat-option value="">Todos</mat-option>
            <mat-option value="AGENDADA">Agendada</mat-option>
            <mat-option value="EM_ANDAMENTO">Em Andamento</mat-option>
            <mat-option value="CONCLUIDA">Concluída</mat-option>
            <mat-option value="CANCELADA">Cancelada</mat-option>
          </mat-select>
        </mat-form-field>

        <mat-form-field appearance="outline" class="filter-field small">
          <mat-label>Tipo</mat-label>
          <mat-select [ngModel]="filtroTipoUso()" (ngModelChange)="filtroTipoUso.set($event)">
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

    <!-- PAINEL: NOVA TAREFA / EDITAR TAREFA -->
    @if (painel() === 'nova') {
      <div class="form-card">
        <div class="form-card-header">
          <h3>{{ editandoTarefaId ? 'Editar Viagem #' + editandoTarefaId : 'Nova Viagem' }}</h3>
          <button mat-icon-button (click)="fecharPainel()"><mat-icon>close</mat-icon></button>
        </div>
        <div class="form-grid">
          <mat-form-field appearance="outline">
            <mat-label>Tipo de Uso *</mat-label>
            <mat-select [(ngModel)]="novaForm.tipoUso">
              @for (tu of tipoUsoOpcoes; track tu.value) {
                <mat-option [value]="tu.value">{{ tu.label }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Origem *</mat-label>
            <input matInput [(ngModel)]="novaForm.origem" [matAutocomplete]="autoOrigem"
                   (ngModelChange)="onOrigemInput($event)" placeholder="Digite o endereço de partida">
            <mat-autocomplete #autoOrigem="matAutocomplete" (optionSelected)="onOrigemSelecionada($event)">
              @for (s of sugestoesOrigem(); track s.descricao) {
                <mat-option [value]="s.descricao"><app-sugestao-endereco [s]="s" /></mat-option>
              }
            </mat-autocomplete>
            @if (geo.aviso()) { <mat-hint class="aviso-geo">{{ geo.aviso() }}</mat-hint> }
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Destino *</mat-label>
            <input matInput [(ngModel)]="novaForm.destino" [matAutocomplete]="autoDestino"
                   (ngModelChange)="onDestinoInput($event)" placeholder="Digite o endereço de chegada">
            <mat-autocomplete #autoDestino="matAutocomplete" (optionSelected)="onDestinoSelecionada($event)">
              @for (s of sugestoesDestino(); track s.descricao) {
                <mat-option [value]="s.descricao"><app-sugestao-endereco [s]="s" /></mat-option>
              }
            </mat-autocomplete>
            @if (geo.aviso()) { <mat-hint class="aviso-geo">{{ geo.aviso() }}</mat-hint> }
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>KM Esperada</mat-label>
            <input matInput type="number" [(ngModel)]="novaForm.kmEsperada"
                   (ngModelChange)="onKmEditadaManualmente()" placeholder="Distância estimada">
            @if (calculandoKm()) {
              <mat-hint>Calculando distância automaticamente…</mat-hint>
            } @else if (kmAutomatica()) {
              <mat-hint>Calculada automaticamente pela rota — você pode ajustar</mat-hint>
            }
          </mat-form-field>
          
          @if (!editandoTarefaId) {
            <mat-form-field appearance="outline">
              <mat-label>Motorista</mat-label>
              <mat-select [(ngModel)]="motoristaSelectValue">
                <mat-option [value]="null">— Sem motorista —</mat-option>
                <mat-option value="SOLICITANTE">
                  Atribuído ao Solicitante
                </mat-option>
                @for (m of motoristasDisponiveis(); track m.id) {
                  <mat-option [value]="m.id">{{ m.nome }} (CNH {{ m.categoriaCnh }})</mat-option>
                }
              </mat-select>
              @if (solicitanteVaiDirigir()) {
                <mat-hint>O solicitante conduzirá o veículo — nenhum motorista será atribuído.</mat-hint>
              }
            </mat-form-field>
            
            <mat-form-field appearance="outline">
              <mat-label>Veículo</mat-label>
              <mat-select [(ngModel)]="novaForm.veiculoId">
                <mat-option [value]="null">— Sem veículo —</mat-option>
                @for (v of veiculosDisponiveis(); track v.id) {
                  <mat-option [value]="v.id">{{ v.placa }} — {{ v.modelo }}</mat-option>
                }
              </mat-select>
            </mat-form-field>
          }
          
          <mat-form-field appearance="outline">
            <mat-label>Data da Viagem</mat-label>
            <input matInput type="date" [(ngModel)]="novaForm.dataAgendada" [min]="dataMinimaTarefa()">
          </mat-form-field>
          <mat-form-field appearance="outline" class="span-2">
            <mat-label>Observações</mat-label>
            <textarea matInput rows="2" [(ngModel)]="novaForm.observacoes" placeholder="Informações adicionais da viagem"></textarea>
          </mat-form-field>
        </div>
        @if (editandoTarefaId) {
          <p class="edit-hint">Editando origem, destino, tipo de uso e data. Motorista e veículo mantêm-se os já atribuídos.</p>
        }
        <div class="form-actions">
          <button mat-button (click)="fecharPainel()">Cancelar</button>
          <button mat-raised-button color="primary" (click)="criarTarefa()" [disabled]="salvando()">
            {{ salvando() ? 'Salvando...' : (editandoTarefaId ? 'Salvar Alterações' : 'Criar Viagem') }}
          </button>
        </div>
      </div>
    }

    <!-- PAINEL: CONCLUIR TAREFA -->
    @if (painel() === 'concluir' && tarefaSelecionada()) {
      <div class="form-card accent">
        <div class="form-card-header">
          <h3>Concluir Viagem #{{ tarefaSelecionada()!.id }}</h3>
          <button mat-icon-button (click)="fecharPainel()"><mat-icon>close</mat-icon></button>
        </div>
        <p class="rota-info">{{ tarefaSelecionada()!.descricaoOrigem }} → {{ tarefaSelecionada()!.descricaoDestino }}</p>
        <mat-form-field appearance="outline" style="width:260px">
          <mat-label>KM Real Rodada *</mat-label>
          <input matInput type="number" [(ngModel)]="kmRodada" placeholder="Ex: 795.5">
        </mat-form-field>
        <div class="form-actions">
          <button mat-button (click)="fecharPainel()">Cancelar</button>
          <button mat-raised-button color="primary" (click)="concluir()" [disabled]="!kmRodada || salvando()">
            Confirmar Conclusão
          </button>
        </div>
      </div>
    }

    <!-- PAINEL: CANCELAR TAREFA -->
    @if (painel() === 'cancelar' && tarefaSelecionada()) {
      <div class="form-card danger">
        <div class="form-card-header">
          <h3>Cancelar Viagem #{{ tarefaSelecionada()!.id }}</h3>
          <button mat-icon-button (click)="fecharPainel()"><mat-icon>close</mat-icon></button>
        </div>
        <mat-form-field appearance="outline" style="width:100%">
          <mat-label>Motivo do Cancelamento *</mat-label>
          <textarea matInput rows="3" [(ngModel)]="motivoCancelamento" placeholder="Justifique o cancelamento..."></textarea>
        </mat-form-field>
        <div class="form-actions">
          <button mat-button (click)="fecharPainel()">Voltar</button>
          <button mat-raised-button color="warn" (click)="cancelar()" [disabled]="!motivoCancelamento || salvando()">
            Confirmar Cancelamento
          </button>
        </div>
      </div>
    }

    <!-- PAINEL: ATRIBUIR MOTORISTA / VEÍCULO -->
    @if (painel() === 'motorista' && tarefaSelecionada()) {
      <div class="form-card">
        <div class="form-card-header">
          <h3>Atribuir Motorista e Veículo — Viagem #{{ tarefaSelecionada()!.id }}</h3>
          <button mat-icon-button (click)="fecharPainel()"><mat-icon>close</mat-icon></button>
        </div>
        <div class="form-grid">
          <mat-form-field appearance="outline">
            <mat-label>Motorista Disponível</mat-label>
            <mat-select [(ngModel)]="motoristaIdSelecionado">
              <mat-option [value]="null">— Remover motorista —</mat-option>
              @for (m of motoristasDisponiveis(); track m.id) {
                <mat-option [value]="m.id">{{ m.nome }} (CNH {{ m.categoriaCnh }})</mat-option>
              }
            </mat-select>
          </mat-form-field>
          <mat-form-field appearance="outline">
            <mat-label>Veículo Disponível</mat-label>
            <mat-select [(ngModel)]="veiculoIdSelecionado">
              <mat-option [value]="null">— Sem veículo —</mat-option>
              @for (v of veiculosDisponiveis(); track v.id) {
                <mat-option [value]="v.id">{{ v.placa }} — {{ v.modelo }}</mat-option>
              }
            </mat-select>
          </mat-form-field>
        </div>
        <div class="form-actions">
          <button mat-button (click)="fecharPainel()">Cancelar</button>
          <button mat-raised-button color="primary" (click)="salvarMotorista()" [disabled]="salvando()">
            Salvar
          </button>
        </div>
      </div>
    }

    <!-- LISTA DE TAREFAS -->
    @if (carregando()) {
      <div class="loading"><mat-spinner diameter="40"/></div>
    } @else {
      <div class="table-container">
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Tipo de Uso</th>
              <th>Veículo</th>
              <th>Rota</th>
              <th>Motorista</th>
              <th>Status</th>
              <th>Data</th>
              <th>Ações</th>
            </tr>
          </thead>
          <tbody>
            @for (t of tarefasFiltradas(); track t.id) {
              <tr>
                <td class="id-col">{{ t.id }}</td>
                <td>
                  <span class="uso-chip" [ngClass]="chipUso(t.tipoUso)">
                    {{ usoLabel(t.tipoUso) }}
                  </span>
                </td>
                <td>
                  @if (t.placaVeiculo) {
                    <strong>{{ t.placaVeiculo }}</strong><br>
                    <span class="sub">{{ t.modeloVeiculo }}</span>
                  } @else {
                    <span class="sem-motorista">— aguardando —</span>
                  }
                </td>
                <td>{{ t.descricaoOrigem }}<br>
                    <span class="sub">→ {{ t.descricaoDestino }}</span></td>
                <td>
                  <span *ngIf="t.nomeMotorista"><strong>{{ t.nomeMotorista }}</strong></span>
                  <span *ngIf="!t.nomeMotorista" class="sem-motorista">—</span>
                </td>
                <td><span class="status-chip" [ngClass]="chipClass(t.statusTarefa)">
                  {{ statusLabel(t.statusTarefa) }}</span></td>
                <td class="sub">
                  @if (t.statusTarefa === 'AGENDADA' && t.dataAgendada) {
                    {{ formatarDataAgendada(t.dataAgendada) }} <span class="tag-agendada">Agendada</span>
                  } @else {
                    {{ t.dataInicio ? (t.dataInicio | date:'dd/MM HH:mm') : '—' }}
                  }
                </td>
                <td class="actions">
                  @if (t.statusTarefa === 'AGENDADA') {
                    <button mat-icon-button color="primary" matTooltip="Iniciar Viagem"
                            (click)="iniciar(t)"><mat-icon>play_arrow</mat-icon></button>
                    <button mat-icon-button matTooltip="Atribuir motorista"
                            (click)="abrirAtribuirMotorista(t)"><mat-icon>person_add</mat-icon></button>
                    <button mat-icon-button matTooltip="Editar"
                            (click)="abrirEdicaoManual(t)"><mat-icon>edit</mat-icon></button>
                    <button mat-icon-button color="warn" matTooltip="Cancelar Viagem"
                            (click)="abrirCancelar(t)"><mat-icon>cancel</mat-icon></button>
                  }
                  @if (t.statusTarefa === 'EM_ANDAMENTO') {
                    <button mat-icon-button color="primary" matTooltip="Concluir Viagem"
                            (click)="abrirConcluir(t)"><mat-icon>check_circle</mat-icon></button>
                    <button mat-icon-button matTooltip="Editar"
                            (click)="abrirEdicaoManual(t)"><mat-icon>edit</mat-icon></button>
                    <button mat-icon-button color="warn" matTooltip="Cancelar Viagem"
                            (click)="abrirCancelar(t)"><mat-icon>cancel</mat-icon></button>
                  }
                </td>
              </tr>
            } @empty {
              <tr><td colspan="8" class="empty">Nenhuma viagem encontrada para estes filtros</td></tr>
            }
          </tbody>
          @if (tarefasFiltradas().length > 0) {
            <tfoot>
              <tr>
                <td colspan="8"><strong>Total: {{ tarefasFiltradas().length }} viagem(ns) listada(s)</strong></td>
              </tr>
            </tfoot>
          }
        </table>
      </div>
    }
  `,
  styles: [`
    .page-header { 
      display: flex; justify-content: space-between; align-items: flex-start;
      margin-bottom: 20px;
      h1 { font-size: 24px; font-weight: 700; color: var(--tms-text-strong); margin: 0; } 
      p { color: var(--tms-text-secondary); margin-top: 4px; } 
    }
    
    /* BARRA DE FILTROS */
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
    
    /* CARTÃO DE FORMULÁRIO (NOVA/EDITAR/CANCELAR/CONCLUIR) */
    .form-card { 
      background: var(--tms-surface); border-radius: 12px; padding: 24px;
      box-shadow: var(--tms-shadow-md); border: 1px solid var(--tms-border); 
      margin-bottom: 20px; border-left: 4px solid var(--tms-primary-blue);
      &.accent { border-left-color: var(--tms-success); }
      &.danger  { border-left-color: var(--tms-danger); } 
    }
    .form-card-header { 
      display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;
      h3 { font-size: 16px; font-weight: 700; color: var(--tms-text-strong); margin: 0; } 
    }
    .form-grid { 
      display: grid; grid-template-columns: repeat(auto-fill, minmax(220px,1fr)); gap: 12px; 
      .span-2 { grid-column: 1/-1; } 
    }
    
    /* BOTÕES DO FORMULÁRIO */
    .form-actions { 
      display: flex; justify-content: flex-end; gap: 8px; margin-top: 12px; 
      button[mat-button] { color: var(--tms-text-strong) !important; }
      button[color="primary"] { background-color: var(--tms-primary-blue) !important; color: #ffffff !important; }
      button[color="warn"] { background-color: var(--tms-danger) !important; color: #ffffff !important; }
    }
    
    .edit-hint { font-size: 12px; color: var(--tms-text-muted); margin: 12px 0 0; font-style: italic; }
    .rota-info { color: var(--tms-primary-blue); font-size: 14px; margin-bottom: 16px; font-weight: 600; }
    .loading { display: grid; place-items: center; height: 200px; }
    
    /* TABELA */
    .table-container { background: var(--tms-surface); border: 1px solid var(--tms-border); border-radius: 12px; box-shadow: var(--tms-shadow-sm); overflow-x: auto; }
    table { 
      width: 100%; border-collapse: collapse; background: var(--tms-surface);
      th { background: var(--tms-surface-alt); padding: 12px 16px; text-align: left; font-size: 12px; font-weight: 600; color: var(--tms-text-header-cell); text-transform: uppercase; }
      td { padding: 12px 16px; border-top: 1px solid var(--tms-border); font-size: 14px; color: var(--tms-text-body);
        .sub { color: var(--tms-text-secondary); font-size: 12px; } 
      }
      tfoot td { border-top: 2px solid var(--tms-border); background: var(--tms-surface-alt); font-size: 14px; color: var(--tms-text-strong); }
    }
    .id-col { color: var(--tms-text-strong); font-size: 12px; }
    .tag-agendada { display: inline-block; margin-top: 4px; font-size: 10px; font-weight: 700; color: var(--tms-warning); background: var(--tms-warning-bg); padding: 2px 6px; border-radius: 8px; }
    .sem-motorista { color: var(--tms-danger); font-style: italic; font-size: 12px; }
    
    .actions { 
      display: flex; gap: 2px; justify-content: flex-start;
      button { color: var(--tms-text-secondary); }
      button[color="primary"] { color: var(--tms-primary-blue) !important; }
      button[color="warn"] { color: var(--tms-danger) !important; }
    }
    
    .empty { text-align: center; color: var(--tms-text-muted) !important; padding: 40px !important; }
    
    /* CHIPS DE STATUS E USO */
    .status-chip { font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 12px; text-transform: uppercase; letter-spacing: 0.5px; }
    .chip-agendada { background: var(--tms-warning-bg); color: var(--tms-warning); }
    .chip-em-andamento { background: var(--tms-info-bg); color: var(--tms-info); }
    .chip-concluida { background: var(--tms-success-bg); color: var(--tms-success); }
    .chip-cancelada { background: var(--tms-danger-bg); color: var(--tms-danger); }

    .uso-chip { font-size: 11px; font-weight: 700; padding: 3px 10px; border-radius: 10px; text-transform: uppercase; }
    .chip-carga      { color: var(--tms-primary-blue); background: var(--tms-info-bg); }
    .chip-passageiro { color: var(--tms-success); background: var(--tms-success-bg); }
    .chip-mista      { color: var(--tms-warning); background: var(--tms-warning-bg); }

    /* Correções Modo Escuro Material */
    ::ng-deep html.dark-theme {
      .mdc-text-field__input, .mat-mdc-input-element, .mat-mdc-select-value-text { color: #ffffff !important; color-scheme: dark !important; }
      .mdc-text-field__input::placeholder, .mat-mdc-input-element::placeholder { color: #9ca3af !important; -webkit-text-fill-color: #9ca3af !important; }
      .mat-mdc-select-arrow svg { fill: #ffffff !important; color: #ffffff !important; }
      .mat-mdc-select-arrow { color: #ffffff !important; }
      input[type="number"]::-webkit-inner-spin-button, input[type="number"]::-webkit-outer-spin-button { background: transparent !important; }
      input[type="date"]::-webkit-calendar-picker-indicator { filter: invert(1); opacity: 0.7; }
    }

    /* Responsividade */
    @media (max-width: 768px) {
      .page-header { flex-direction: column; gap: 8px; }
      .form-grid { grid-template-columns: 1fr !important; }
      table { font-size: 12px; }
      th, td { padding: 8px 10px; }
      .form-card { padding: 16px; }
      .filter-bar { flex-wrap: wrap; }
      .filter-field { width: 100%; }
    }
  `]
})
export class TarefasComponent implements OnInit {
  tarefas              = signal<Tarefa[]>([]);

  // Sinais para os filtros avançados
  filtroBusca = signal<string>('');
  filtroDataInicio = signal<string>('');
  filtroDataFim = signal<string>('');
  filtroStatus = signal<string>('');
  filtroTipoUso = signal<string>('');

  /** Ordem de exibição: em andamento primeiro, agendadas no meio, concluídas/canceladas por último. */
  private ordemStatus: Record<StatusTarefa, number> = {
    EM_ANDAMENTO: 0,
    AGENDADA: 1,
    CONCLUIDA: 2,
    CANCELADA: 3
  };

  // ── COMPUTEDS REATIVOS (Aplicam os filtros e mantêm a ordenação) ──
  temFiltroAtivo = computed(() => {
    return !!(this.filtroBusca() || this.filtroDataInicio() || this.filtroDataFim() || 
              this.filtroStatus() || this.filtroTipoUso());
  });

  tarefasFiltradas = computed(() => {
    const busca = this.filtroBusca().toLowerCase();
    const status = this.filtroStatus();
    const tipo = this.filtroTipoUso();
    const inicio = this.filtroDataInicio();
    const fim = this.filtroDataFim();

    // 1. Aplica todos os filtros
    const filtradas = this.tarefas().filter(t => {
      if (status && t.statusTarefa !== status) return false;
      if (tipo && t.tipoUso !== tipo) return false;

      // Filtro de data: usa a dataAgendada (para Agendadas) ou a data de Início/Criação
      if (inicio || fim) {
        const dataRef = t.dataAgendada || (t.dataInicio ? t.dataInicio.split('T')[0] : null) || (t.createdAt ? t.createdAt.split('T')[0] : null);
        if (!dataRef) return false;
        if (inicio && dataRef < inicio) return false;
        if (fim && dataRef > fim + 'T23:59:59') return false;
      }

      // Filtro de texto (Rota, Placa, Motorista)
      if (busca) {
        const origem = (t.descricaoOrigem || '').toLowerCase();
        const destino = (t.descricaoDestino || '').toLowerCase();
        const placa = (t.placaVeiculo || '').toLowerCase();
        const motorista = (t.nomeMotorista || '').toLowerCase();
        if (!origem.includes(busca) && !destino.includes(busca) && !placa.includes(busca) && !motorista.includes(busca)) {
          return false;
        }
      }

      return true;
    });

    // 2. Aplica a ordenação nas tarefas que sobraram
    return filtradas.sort((a, b) => {
      const diff = this.ordemStatus[a.statusTarefa] - this.ordemStatus[b.statusTarefa];
      if (diff !== 0) return diff;

      if (a.statusTarefa === 'AGENDADA') {
        return (a.dataAgendada ?? '').localeCompare(b.dataAgendada ?? '');
      }
      const dataA = a.dataInicio ?? a.createdAt ?? '';
      const dataB = b.dataInicio ?? b.createdAt ?? '';
      return dataB.localeCompare(dataA);
    });
  });

  veiculosDisponiveis  = signal<Veiculo[]>([]);
  motoristasDisponiveis = signal<Motorista[]>([]);
  carregando           = signal(true);
  salvando             = signal(false);
  painel               = signal<PainelAtivo>(null);
  tarefaSelecionada    = signal<Tarefa | null>(null);

  kmRodada: number | null = null;
  motivoCancelamento = '';
  motoristaIdSelecionado: number | null = null;
  veiculoIdSelecionado: number | null = null;
  solicitacaoVinculadaId: number | null = null;
  editandoTarefaId: number | null = null;
  solicitacaoVinculada: SolicitacaoViagem | null = null;

  novaForm = {
    tipoUso: 'CARGA' as TipoUso,
    origem: '',
    destino: '',
    kmEsperada: null as number | null,
    observacoes: '',
    motoristaId: null as number | null,
    veiculoId: null as number | null,
    dataAgendada: '' as string
  };

  solicitanteVaiDirigir = signal<boolean>(false);

  /** Getter/setter "proxy" pro mat-select — permite um 3º valor (SOLICITANTE) além dos IDs reais. */
  get motoristaSelectValue(): number | 'SOLICITANTE' | null {
    return this.solicitanteVaiDirigir() ? 'SOLICITANTE' : this.novaForm.motoristaId;
  }
  set motoristaSelectValue(valor: number | 'SOLICITANTE' | null) {
    if (valor === 'SOLICITANTE') {
      this.solicitanteVaiDirigir.set(true);
      this.novaForm.motoristaId = null;
    } else {
      this.solicitanteVaiDirigir.set(false);
      this.novaForm.motoristaId = valor;
    }
  }

  // --- Autocomplete de endereços (Nominatim) + cálculo de KM (OSRM) ---
  sugestoesOrigem = signal<EnderecoSugestao[]>([]);
  sugestoesDestino = signal<EnderecoSugestao[]>([]);
  private origemSelecionada: EnderecoSugestao | null = null;
  private destinoSelecionada: EnderecoSugestao | null = null;
  calculandoKm = signal(false);
  kmAutomatica = signal(false);
  private origemInput$ = new Subject<string>();
  private destinoInput$ = new Subject<string>();

  /** Dispara a busca de endereços conforme o admin digita a origem. */
  onOrigemInput(valor: string): void {
    this.origemSelecionada = null; // o texto mudou → invalida a seleção anterior
    this.origemInput$.next(valor ?? '');
  }

  /** Dispara a busca de endereços conforme o admin digita o destino. */
  onDestinoInput(valor: string): void {
    this.destinoSelecionada = null;
    this.destinoInput$.next(valor ?? '');
  }

  /** Admin escolheu uma sugestão de origem: guarda as coordenadas e tenta calcular a KM. */
  onOrigemSelecionada(e: MatAutocompleteSelectedEvent): void {
    const desc = e.option.value as string;
    this.origemSelecionada = this.sugestoesOrigem().find(s => s.descricao === desc) ?? null;
    this.calcularKmSeAmbos();
  }

  onDestinoSelecionada(e: MatAutocompleteSelectedEvent): void {
    const desc = e.option.value as string;
    this.destinoSelecionada = this.sugestoesDestino().find(s => s.descricao === desc) ?? null;
    this.calcularKmSeAmbos();
  }

  /** Quando o admin digita a KM à mão, deixa de ser "automática". */
  onKmEditadaManualmente(): void {
    this.kmAutomatica.set(false);
  }

  /** Só calcula quando origem E destino têm coordenadas (ambos escolhidos na lista). */
  private calcularKmSeAmbos(): void {
    if (!this.origemSelecionada || !this.destinoSelecionada) return;
    this.calculandoKm.set(true);
    this.geo.calcularRota(this.origemSelecionada, this.destinoSelecionada).subscribe({
      next: r => {
        if (r.kmEsperada != null) {
          this.novaForm.kmEsperada = r.kmEsperada; // preenche, mas o campo continua editável
          this.kmAutomatica.set(true);
        }
        this.calculandoKm.set(false);
      },
      error: () => this.calculandoKm.set(false)
    });
  }

  dataMinimaTarefa(): string {
    return new Date().toISOString().split('T')[0];
  }

  tipoUsoOpcoes = [
    { value: 'CARGA'      as TipoUso, label: 'Carga' },
    { value: 'PASSAGEIRO' as TipoUso, label: 'Passageiro' },
    { value: 'MISTO'      as TipoUso, label: 'Mista (carga + passageiros)' }
  ];

  constructor(
    private svc: TarefaService,
    private veiculoSvc: VeiculoService,
    private motoristaSvc: MotoristaService,
    private solicitacaoSvc: SolicitacaoService,
    readonly geo: GeoService,
    private snack: MatSnackBar,
    private route: ActivatedRoute,
    private router: Router
  ) {
    // Busca de endereços com debounce (respeita a política de uso do Nominatim:
    // no máx. ~1 req/s) — só busca a partir de 3 caracteres.
    this.origemInput$.pipe(
      debounceTime(400),
      distinctUntilChanged(),
      switchMap(q => this.geo.sugerir(q))
    ).subscribe(lista => this.sugestoesOrigem.set(lista));

    this.destinoInput$.pipe(
      debounceTime(400),
      distinctUntilChanged(),
      switchMap(q => this.geo.sugerir(q))
    ).subscribe(lista => this.sugestoesDestino.set(lista));

    // Campo vazio já mostra os locais conhecidos (unidades, postos, sede): dá para escolher sem digitar.
    this.geo.sugerir('').subscribe(lista => { this.sugestoesOrigem.set(lista); this.sugestoesDestino.set(lista); });
  }

  ngOnInit(): void {
    this.carregar();

    const editarTarefaId = this.route.snapshot.queryParamMap.get('editarTarefaId');
    if (editarTarefaId) {
      const tarefaId = Number(editarTarefaId);
      const solId = this.route.snapshot.queryParamMap.get('solicitacaoId');
      if (solId) {
        this.solicitacaoVinculadaId = Number(solId);
        this.solicitacaoSvc.buscarPorId(this.solicitacaoVinculadaId).subscribe({
          next: s => this.aplicarEdicaoSolicitacao(s, tarefaId),
          error: () => this.snack.open('Não foi possível carregar a solicitação.', '', { duration: 4000 })
        });
      }
      return;
    }

    if (this.route.snapshot.queryParamMap.get('novo')) {
      this.abrirPainel('nova');
      const solId = this.route.snapshot.queryParamMap.get('solicitacaoId');
      if (solId) {
        this.solicitacaoVinculadaId = Number(solId);
        this.solicitacaoSvc.buscarPorId(this.solicitacaoVinculadaId).subscribe({
          next: s => this.aplicarSolicitacao(s),
          error: () => this.snack.open('Não foi possível carregar a solicitação vinculada.', '', { duration: 4000 })
        });
      }
    }
  }

  limparFiltros(): void {
    this.filtroBusca.set('');
    this.filtroDataInicio.set('');
    this.filtroDataFim.set('');
    this.filtroStatus.set('');
    this.filtroTipoUso.set('');
  }

  private aplicarEdicaoSolicitacao(s: SolicitacaoViagem, tarefaId: number): void {
    this.solicitacaoVinculada = s;
    this.editandoTarefaId = tarefaId;
    this.painel.set('nova');
    this.scrollToTop();
    this.solicitanteVaiDirigir.set(false);
    this.novaForm = { tipoUso: 'CARGA', origem: '', destino: '', kmEsperada: null,
                      observacoes: '', motoristaId: null, veiculoId: null,
                      dataAgendada: new Date().toISOString().split('T')[0] };
    this.motoristaSvc.listarDisponiveis().subscribe(m => this.motoristasDisponiveis.set(m));
    this.veiculoSvc.listar().subscribe(v => this.veiculosDisponiveis.set(
      v.filter(veic => veic.status === 'DISPONIVEL')
    ));
    this.aplicarSolicitacao(s);
    this.editandoTarefaId = tarefaId;
    this.snack.open(`Editando tarefa #${tarefaId} com os dados atualizados da solicitação.`, '', { duration: 5000 });
  }

  abrirEdicaoManual(t: Tarefa): void {
    this.editandoTarefaId = t.id!;
    this.solicitacaoVinculadaId = null;
    this.solicitacaoVinculada = null;
    this.painel.set('nova');
    this.scrollToTop();
    this.solicitanteVaiDirigir.set(false);
    this.novaForm = {
      tipoUso: t.tipoUso,
      origem: t.descricaoOrigem,
      destino: t.descricaoDestino,
      kmEsperada: t.kmEsperada ?? null,
      observacoes: t.observacoes ?? '',
      motoristaId: t.motoristaId ?? null,
      veiculoId: t.veiculoId ?? null,
      dataAgendada: t.dataAgendada ?? new Date().toISOString().split('T')[0]
    };
  }

  private aplicarSolicitacao(s: SolicitacaoViagem): void {
    this.solicitacaoVinculada = s;
    this.novaForm.tipoUso = s.tipoUso;
    this.novaForm.origem = s.descricaoOrigem;
    this.novaForm.destino = s.descricaoDestino;
    this.novaForm.dataAgendada = s.dataViagem;
    // O solicitante já declarou que vai dirigir ele mesmo — pré-seleciona a
    // mesma opção do dropdown de motorista (o admin ainda pode mudar).
    if (s.conduzidoPeloSolicitante) {
      this.solicitanteVaiDirigir.set(true);
    }
    const partes: string[] = [];
    partes.push(`trajeto: ${s.tipoTrajeto === 'URBANA' ? 'Urbana' : 'Intermunicipal'}`);
    if (s.qtdPassageiros) partes.push(`${s.qtdPassageiros} passageiro(s)`);
    if (s.kgCarga) partes.push(`${s.kgCarga} kg de carga`);
    if (s.observacoes) partes.push(`obs. do solicitante: ${s.observacoes}`);
    if (s.conduzidoPeloSolicitante) partes.push(`documento SEI (uso do veículo pelo solicitante): ${s.documentoSei}`);
    partes.push(`solicitante: ${s.solicitanteNome}`);
    this.novaForm.observacoes = 'Solicitação #' + s.id + ' — ' + partes.join(' | ');
  }

  carregar(): void {
    this.carregando.set(true);
    // Removemos o envio do status para a API para termos todos os dados no cliente e filtrarmos pelo Computed
    this.svc.listar().subscribe({
      next: t => { this.tarefas.set(t); this.carregando.set(false); },
      error: () => this.carregando.set(false)
    });
  }

  private scrollToTop(): void {
    document.querySelector('.content')?.scrollTo({ top: 0, behavior: 'smooth' });
  }

  abrirPainel(p: PainelAtivo): void {
    this.painel.set(p);
    this.scrollToTop();
    if (p === 'nova') {
      this.editandoTarefaId = null;
      this.solicitacaoVinculadaId = null;
      this.solicitacaoVinculada = null;
      this.solicitanteVaiDirigir.set(false);
      this.novaForm = { tipoUso: 'CARGA', origem: '', destino: '', kmEsperada: null,
                        observacoes: '', motoristaId: null, veiculoId: null,
                        dataAgendada: new Date().toISOString().split('T')[0] };
      this.motoristaSvc.listarDisponiveis().subscribe(m => this.motoristasDisponiveis.set(m));
      this.veiculoSvc.listar().subscribe(v => this.veiculosDisponiveis.set(
        v.filter(veic => veic.status === 'DISPONIVEL')
      ));
    }
  }

  fecharPainel(): void {
    this.painel.set(null);
    this.tarefaSelecionada.set(null);
    this.kmRodada = null;
    this.motivoCancelamento = '';
    this.motoristaIdSelecionado = null;
    this.veiculoIdSelecionado = null;
    this.editandoTarefaId = null;
    this.solicitanteVaiDirigir.set(false);
  }

  criarTarefa(): void {
    if (!this.novaForm.tipoUso || !this.novaForm.origem || !this.novaForm.destino) {
      this.snack.open('Preencha tipo de uso, origem e destino.', '', { duration: 3000 }); return;
    }

    const hoje = new Date().toISOString().split('T')[0];
    const imediata = !this.novaForm.dataAgendada || this.novaForm.dataAgendada === hoje;

    const precisaMotorista = !this.solicitanteVaiDirigir();
    if (imediata && ((precisaMotorista && !this.novaForm.motoristaId) || !this.novaForm.veiculoId)) {
      const msg = precisaMotorista
        ? 'Viagem imediata exige motorista e veículo selecionados.'
        : 'Viagem imediata exige veículo selecionado.';
      this.snack.open(msg, '', { duration: 5000 });
      return;
    }

    this.salvando.set(true);

    // Ajusta as observações caso o solicitante vá dirigir
    let obsFinal = this.novaForm.observacoes;
    if (this.solicitanteVaiDirigir()) {
      const prefixo = this.solicitacaoVinculada?.solicitanteNome
        ? `[Conduzido pelo solicitante: ${this.solicitacaoVinculada.solicitanteNome}]`
        : `[Conduzido pelo próprio solicitante]`;
        
      if (!obsFinal.includes('[Conduzido pelo')) {
        obsFinal = `${prefixo} ${obsFinal}`.trim();
      }
    }

    if (this.editandoTarefaId) {
      this.svc.atualizarDados(this.editandoTarefaId, {
        descricaoOrigem:  this.novaForm.origem,
        descricaoDestino: this.novaForm.destino,
        tipoUso:          this.novaForm.tipoUso,
        dataAgendada:     this.novaForm.dataAgendada || null as any
      }).subscribe({
        next: (tarefa) => {
          this.fecharPainel(); this.carregar();
          this.router.navigate(['/admin/tarefas']);
          this.snack.open(`Viagem #${tarefa.id} atualizada!`, '', { duration: 5000 });
          this.editandoTarefaId = null;
          this.solicitacaoVinculadaId = null;
          this.solicitacaoVinculada = null;
          this.salvando.set(false);
        },
        error: (e) => {
          this.snack.open(e.error?.mensagem ?? 'Erro ao atualizar viagem.', '', { duration: 4000 });
          this.salvando.set(false);
        }
      });
      return;
    }

    this.svc.criar({
      tipoUso:          this.novaForm.tipoUso,
      descricaoOrigem:  this.novaForm.origem,
      descricaoDestino: this.novaForm.destino,
      kmEsperada:       this.novaForm.kmEsperada ?? undefined,
      observacoes:      obsFinal, // Observação atualizada com a info do condutor
      motoristaId:      this.novaForm.motoristaId ?? undefined,
      veiculoId:        this.novaForm.veiculoId ?? undefined,
      dataAgendada:     this.novaForm.dataAgendada || null as any,
      solicitacaoId:    this.solicitacaoVinculadaId ?? undefined
    }).subscribe({
      next: (tarefa) => {
        this.fecharPainel(); this.carregar();
        const msg = imediata
          ? `Viagem #${tarefa.id} iniciada (imediata)!`
          : `Viagem #${tarefa.id} agendada para ${this.formatarDataAgendada(this.novaForm.dataAgendada)}!`;
        if (this.solicitacaoVinculadaId) {
          this.router.navigate(['/admin/tarefas']);
          this.snack.open(`Viagem #${tarefa.id} criada a partir da solicitação #${this.solicitacaoVinculadaId}.`, '', { duration: 5000 });
          this.solicitacaoVinculadaId = null;
          this.solicitacaoVinculada = null;
        } else {
          this.snack.open(msg, '', { duration: 4000 });
        }
        this.salvando.set(false);
      },
      error: (e) => { this.snack.open(e.error?.mensagem ?? 'Erro ao criar viagem.', '', { duration: 4000 });
                      this.salvando.set(false); }
    });
  }

  iniciar(t: Tarefa): void {
    this.svc.iniciar(t.id!).subscribe({
      next: () => { this.carregar(); this.snack.open('Viagem iniciada!', '', { duration: 3000 }); },
      error: (e) => this.snack.open(e.error?.mensagem ?? 'Erro ao iniciar.', '', { duration: 4000 })
    });
  }

  abrirConcluir(t: Tarefa): void { this.tarefaSelecionada.set(t); this.painel.set('concluir'); this.scrollToTop(); }
  concluir(): void {
    this.salvando.set(true);
    this.svc.concluir(this.tarefaSelecionada()!.id!, this.kmRodada!).subscribe({
      next: () => { this.fecharPainel(); this.carregar();
                    this.snack.open('Viagem concluída!', '', { duration: 3000 });
                    this.salvando.set(false); },
      error: (e) => { this.snack.open(e.error?.mensagem ?? 'Erro.', '', { duration: 4000 });
                      this.salvando.set(false); }
    });
  }

  abrirCancelar(t: Tarefa): void { this.tarefaSelecionada.set(t); this.painel.set('cancelar'); this.scrollToTop(); }
  cancelar(): void {
    this.salvando.set(true);
    this.svc.cancelar(this.tarefaSelecionada()!.id!, this.motivoCancelamento).subscribe({
      next: () => { this.fecharPainel(); this.carregar();
                    this.snack.open('Viagem cancelada.', '', { duration: 3000 });
                    this.salvando.set(false); },
      error: (e) => { this.snack.open(e.error?.mensagem ?? 'Erro.', '', { duration: 4000 });
                      this.salvando.set(false); }
    });
  }

  abrirAtribuirMotorista(t: Tarefa): void {
    this.tarefaSelecionada.set(t);
    this.motoristaIdSelecionado = t.motoristaId ?? null;
    this.veiculoIdSelecionado = t.veiculoId ?? null;
    this.motoristaSvc.listarDisponiveis().subscribe(m => this.motoristasDisponiveis.set(m));
    this.veiculoSvc.listar().subscribe(v => this.veiculosDisponiveis.set(
      v.filter(veic => veic.status === 'DISPONIVEL')
    ));
    this.painel.set('motorista');
    this.scrollToTop();
  }

  /** Salva motorista e veículo do mesmo painel — cobre o caso de uma viagem agendada
   *  sem veículo definido na criação, que precisa ser atribuído depois. */
  salvarMotorista(): void {
    this.salvando.set(true);
    const id = this.tarefaSelecionada()!.id!;
    const motoristaOp = this.motoristaIdSelecionado
      ? this.svc.atribuirMotorista(id, this.motoristaIdSelecionado)
      : this.svc.removerMotorista(id);

    motoristaOp.subscribe({
      next: () => {
        const veiculoOp = this.veiculoIdSelecionado
          ? this.svc.atribuirVeiculo(id, this.veiculoIdSelecionado)
          : this.svc.removerVeiculo(id);
        veiculoOp.subscribe({
          next: () => { this.fecharPainel(); this.carregar();
                        this.snack.open('Motorista/veículo atualizados!', '', { duration: 3000 });
                        this.salvando.set(false); },
          error: (e) => { this.snack.open(e.error?.mensagem ?? 'Erro ao atribuir veículo.', '', { duration: 4000 });
                          this.salvando.set(false); }
        });
      },
      error: (e) => { this.snack.open(e.error?.mensagem ?? 'Erro.', '', { duration: 4000 });
                      this.salvando.set(false); }
    });
  }

  formatarDataAgendada(d: string): string {
    const [ano, mes, dia] = d.split('-');
    return `${dia}/${mes}/${ano}`;
  }

  chipClass(s: StatusTarefa): string {
    return { AGENDADA:'chip-agendada', EM_ANDAMENTO:'chip-em-andamento',
             CONCLUIDA:'chip-concluida', CANCELADA:'chip-cancelada' }[s];
  }
  statusLabel(s: StatusTarefa): string {
    return { AGENDADA:'Agendada', EM_ANDAMENTO:'Em Andamento',
             CONCLUIDA:'Concluída', CANCELADA:'Cancelada' }[s];
  }
  chipUso(c: TipoUso): string {
    return { CARGA:'chip-carga', PASSAGEIRO:'chip-passageiro', MISTO:'chip-mista' }[c];
  }
  usoLabel(c: TipoUso): string {
    return { CARGA:'Carga', PASSAGEIRO:'Passageiro', MISTO:'Mista' }[c] ?? c;
  }
}