import { Component, OnInit, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { provideDatasBrasileiras } from '../../../core/date/br-date-adapter';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { SolicitacaoService } from '../../../core/services/solicitacao.service';
import { AuthService } from '../../../core/services/auth.service';
import { SolicitacaoViagem, StatusSolicitacao, SolicitacaoViagemRequest, ParadaRequest, TipoTrajeto } from '../../../core/models/solicitacao.model';
import { TipoUso } from '../../../core/models/tarefa.model';

/** Limite de paradas no modal de edição — alinhado com o backend (não exibido na UI). */
const LIMITE_PARADAS = 20;

@Component({
  selector: 'app-minhas-solicitacoes',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatTooltipModule, MatButtonModule, MatDatepickerModule, MatNativeDateModule,
            MatFormFieldModule, MatInputModule, MatSelectModule, MatCheckboxModule,
            MatProgressSpinnerModule, MatSnackBarModule],
  providers: [provideDatasBrasileiras()],
  template: `
    <div class="page">
      <div class="page-header">
        <h2 class="page-title">Minhas Solicitações</h2>
      </div>

      @if (!authService.podeSolicitarViagem()) {
        <div class="aviso-sem-permissao">
          <mat-icon>info</mat-icon>
          <span>Seu perfil não permite solicitar novas viagens. Contate seu Coordenador de setor para solicitar viagens.</span>
        </div>
      }

      @if (carregando()) {
        <div class="loading"><mat-spinner diameter="40"/></div>
      } @else {
        @if (solicitacoes().length === 0) {
          <div class="empty-state">
            <mat-icon>inbox</mat-icon>
            <p>Você ainda não fez nenhuma solicitação de viagem.</p>
          </div>
        } @else {
          @for (s of solicitacoes(); track s.id) {
            <div class="solicitacao-card" [ngClass]="chipClass(s.status!)">
              <div class="card-header">
                <div class="rota">
                  <span>{{ s.descricaoOrigem }}</span>
                  @if (s.paradas && s.paradas.length > 0) {
                    <mat-icon class="rota-arrow" matTooltip="{{ s.paradas.length }} parada(s)">add_road</mat-icon>
                  }
                  <mat-icon>arrow_forward</mat-icon>
                  <span>{{ s.descricaoDestino }}</span>
                </div>
                <span class="status-chip" [ngClass]="chipClass(s.status!)">
                  {{ statusLabel(s.status!) }}
                </span>
              </div>

              <!-- Paradas intermediárias -->
              @if (s.paradas && s.paradas.length > 0) {
                <div class="paradas-lista">
                  @for (p of s.paradas; track p.id) {
                    <div class="parada-item">
                      <span class="parada-num">{{ p.ordem }}</span>
                      <mat-icon class="parada-pin">location_on</mat-icon>
                      <span class="parada-desc">{{ p.descricao }}</span>
                    </div>
                  }
                </div>
              }

              <div class="card-details">
                <div class="detail"><mat-icon>category</mat-icon> {{ tipoUsoLabel(s.tipoUso) }}</div>
                <div class="detail"><mat-icon>{{ s.tipoTrajeto === 'URBANA' ? 'location_city' : 'map' }}</mat-icon> {{ tipoTrajetoLabel(s.tipoTrajeto) }}</div>
                @if (s.qtdPassageiros) { <div class="detail"><mat-icon>groups</mat-icon> {{ s.qtdPassageiros }} passageiro(s)</div> }
                @if (s.kgCarga) { <div class="detail"><mat-icon>scale</mat-icon> {{ s.kgCarga }} kg</div> }
                <div class="detail"><mat-icon>event</mat-icon> {{ s.dataViagem | date:'dd/MM/yyyy' }}</div>
                @if (s.conduzidoPeloSolicitante) {
                  <div class="detail" matTooltip="SEI {{ s.documentoSei }}"><mat-icon>drive_eta</mat-icon> Você dirige</div>
                }
              </div>

              @if (s.status === 'RECUSADA' && s.comentarioRecusa) {
                <div class="recusa-box"><mat-icon>warning</mat-icon><span>{{ s.comentarioRecusa }}</span></div>
              }
              @if (s.status === 'ACEITA' && s.tarefaId) {
                <div class="aceita-box"><mat-icon>check_circle</mat-icon><span>Tarefa #{{ s.tarefaId }} criada.</span></div>
              }
              @if (s.status === 'EDITADA_PENDENTE') {
                <div class="editada-box"><mat-icon>edit</mat-icon><span>Edição aguardando aprovação do admin.</span></div>
              }

              @if (s.status === 'ACEITA') {
                <button mat-stroked-button color="primary" (click)="abrirEdicao(s)" class="btn-editar">
                  <mat-icon>edit</mat-icon> Editar Solicitação
                </button>
              }
            </div>
          }
        }
      }

      @if (editando()) {
        <div class="modal-backdrop" (click)="fecharEdicao()">
          <div class="modal-card" (click)="$event.stopPropagation()">
            <div class="modal-header">
              <h3>Editar Solicitação #{{ editando()!.id }}</h3>
              <button mat-icon-button (click)="fecharEdicao()"><mat-icon>close</mat-icon></button>
            </div>
            <div class="modal-body">
              <div class="form-grid">
                <mat-form-field appearance="outline" class="span-2">
                  <mat-label>Origem *</mat-label>
                  <input matInput [(ngModel)]="editForm.origem">
                </mat-form-field>
                <mat-form-field appearance="outline" class="span-2">
                  <mat-label>Destino *</mat-label>
                  <input matInput [(ngModel)]="editForm.destino">
                </mat-form-field>

                <!-- Paradas no modal de edição -->
                <div class="paradas-section span-2">
                  <div class="paradas-header">
                    <div class="paradas-titulo">
                      <mat-icon>add_road</mat-icon>
                      <span>Paradas intermediárias</span>
                      @if (editParadas().length > 0) {
                        <span class="paradas-count">{{ editParadas().length }}</span>
                      }
                    </div>
                    @if (podeAdicionarParadaEdicao()) {
                      <button mat-stroked-button color="primary" type="button"
                              (click)="adicionarParadaEdicao()" class="btn-add-parada">
                        <mat-icon>add_location_alt</mat-icon>
                        Adicionar parada
                      </button>
                    }
                  </div>
                  @if (editParadas().length === 0) {
                    <p class="paradas-hint">Adicione paradas entre a origem e o destino, se necessário.</p>
                  } @else {
                    <div class="paradas-lista-edit">
                      @for (p of editParadas(); track $index) {
                        <div class="parada-item-edit">
                          <span class="parada-ordem">{{ $index + 1 }}</span>
                          <mat-form-field appearance="outline" class="parada-input">
                            <mat-label>Endereço da parada</mat-label>
                            <input matInput [(ngModel)]="p.descricao" placeholder="Digite o endereço da parada">
                          </mat-form-field>
                          <button mat-icon-button type="button" color="warn"
                                  (click)="removerParadaEdicao($index)" title="Remover parada">
                            <mat-icon>close</mat-icon>
                          </button>
                        </div>
                      }
                    </div>
                  }
                </div>

                <mat-form-field appearance="outline">
                  <mat-label>Tipo de Trajeto *</mat-label>
                  <mat-select [(ngModel)]="editForm.tipoTrajeto" (ngModelChange)="onTipoTrajetoChangeEdicao()">
                    <mat-option value="URBANA">Urbana</mat-option>
                    <mat-option value="INTERMUNICIPAL">Intermunicipal</mat-option>
                  </mat-select>
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Tipo *</mat-label>
                  <mat-select [(ngModel)]="editForm.tipoUso">
                    <mat-option value="CARGA">Carga</mat-option>
                    <mat-option value="PASSAGEIRO">Passageiro</mat-option>
                    <mat-option value="MISTO">Misto</mat-option>
                  </mat-select>
                </mat-form-field>
                <mat-form-field appearance="outline">
                  <mat-label>Data da Viagem *</mat-label>
                  <input matInput [matDatepicker]="pickerEdit" [(ngModel)]="editForm.dataViagem"
                         [min]="dataMinimaDate()" [matDatepickerFilter]="filtrarDatasPassadas">
                  <mat-datepicker-toggle matSuffix [for]="pickerEdit"></mat-datepicker-toggle>
                  <mat-datepicker #pickerEdit></mat-datepicker>
                  <mat-hint>{{ editForm.tipoTrajeto === 'URBANA' ? 'Sem antecedência mínima' : 'Mínimo 3 dias de antecedência' }}</mat-hint>
                </mat-form-field>
                @if (editForm.tipoUso === 'CARGA' || editForm.tipoUso === 'MISTO') {
                  <mat-form-field appearance="outline">
                    <mat-label>KG de Carga *</mat-label>
                    <input matInput type="number" [(ngModel)]="editForm.kgCarga">
                  </mat-form-field>
                }
                @if (editForm.tipoUso === 'PASSAGEIRO' || editForm.tipoUso === 'MISTO') {
                  <mat-form-field appearance="outline">
                    <mat-label>Qtd Passageiros *</mat-label>
                    <input matInput type="number" [(ngModel)]="editForm.qtdPassageiros">
                  </mat-form-field>
                }

                <!-- CONDUÇÃO PRÓPRIA -->
                <div class="conducao-propria span-2">
                  <mat-checkbox [(ngModel)]="editForm.conduzidoPeloSolicitante" color="primary">
                    Vou dirigir eu mesmo (sem motorista atribuído)
                  </mat-checkbox>
                  @if (editForm.conduzidoPeloSolicitante) {
                    <mat-form-field appearance="outline" class="campo-sei">
                      <mat-label>Documento SEI *</mat-label>
                      <input matInput [(ngModel)]="editForm.documentoSei"
                             placeholder="Ex: 00000.000000/2026-00">
                      <mat-hint>Número do documento SEI que autoriza o uso do veículo por você.</mat-hint>
                    </mat-form-field>
                  }
                </div>
              </div>
              @if (erro()) {
                <div class="erro-box"><mat-icon>error</mat-icon><span>{{ erro() }}</span></div>
              }
            </div>
            <div class="modal-footer">
              <button mat-button class="btn-cancelar" (click)="fecharEdicao()">Cancelar</button>
              <button mat-raised-button color="primary" (click)="salvarEdicao()" [disabled]="salvando()">
                {{ salvando() ? 'Enviando...' : 'Enviar Edição' }}
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .page { max-width: 600px; margin: 0 auto; }
    .page-title { font-size: 20px; font-weight: 700; color: #1A1A2E; margin-bottom: 20px; }
    .loading { display: grid; place-items: center; height: 200px; }
    .solicitacao-card {
      background: white; border-radius: 12px; padding: 16px; margin-bottom: 12px;
      box-shadow: 0 1px 4px rgba(0,0,0,.06);
      &.PENDENTE { border-left: 4px solid #1F3A5F; }
      &.ACEITA { border-left: 4px solid #2E7D32; }
      &.RECUSADA { border-left: 4px solid #C62828; }
      &.EDITADA_PENDENTE { border-left: 4px solid #FF6F00; }
    }
    .card-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;
      .rota { display: flex; align-items: center; gap: 6px; font-size: 14px; font-weight: 600; color: #1A1A2E;
        mat-icon { font-size: 16px; width: 16px; height: 16px; color: #5C6370; }
        .rota-arrow { color: #7B1FA2; font-size: 16px; width: 16px; height: 16px; } } }
    .status-chip { font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 12px; text-transform: uppercase;
      &.PENDENTE { background: #BBDEFB; color: #14263F; }
      &.ACEITA { background: #C8E6C9; color: #1B5E20; }
      &.RECUSADA { background: #FFCDD2; color: #B71C1C; }
      &.EDITADA_PENDENTE { background: #FFE0B2; color: #BF360C; } }
    .card-details { display: flex; gap: 16px; flex-wrap: wrap; margin-bottom: 8px;
      .detail { display: flex; align-items: center; gap: 6px; font-size: 12px; color: #5C6370;
        mat-icon { font-size: 15px; width: 15px; height: 15px; color: #90A4AE; } } }
    .recusa-box, .aceita-box, .editada-box {
      display: flex; align-items: center; gap: 8px; border-radius: 8px; padding: 10px 12px; margin-top: 8px; font-size: 12px;
      mat-icon { font-size: 16px; width: 16px; height: 16px; } }
    .recusa-box { background: #FFEBEE; color: #B71C1C; }
    .aceita-box { background: #E8F5E9; color: #1B5E20; }
    .editada-box { background: #FFF3E0; color: #E65100; }
    .btn-editar { margin-top: 8px; }
    .empty-state { text-align: center; padding: 48px; color: #9E9E9E;
      mat-icon { font-size: 48px; width: 48px; height: 48px; display: block; margin: 0 auto 8px; } }

    .aviso-sem-permissao {
      display: flex; align-items: flex-start; gap: 8px;
      background: #E3F2FD; border: 1px solid #90CAF9; border-radius: 8px;
      padding: 12px; margin-bottom: 16px;
      mat-icon { color: #1F3A5F; font-size: 18px; width: 18px; height: 18px; flex-shrink: 0; }
      span { font-size: 13px; color: #14263F; line-height: 1.4; }
    }

    /* === Paradas (exibição no card) === */
    .paradas-lista {
      display: flex; flex-wrap: wrap; gap: 6px; margin-bottom: 10px;
      padding: 8px; background: #FAFAFC; border-radius: 6px; border: 1px dashed #E8E8F0;
    }
    .parada-item {
      display: inline-flex; align-items: center; gap: 4px;
      background: white; border: 1px solid #E0E0E8; border-radius: 14px;
      padding: 3px 10px 3px 4px; font-size: 12px; color: #1A1A2E;
    }
    .parada-num {
      width: 18px; height: 18px; border-radius: 50%; background: #7B1FA2; color: white;
      font-size: 10px; font-weight: 700; display: flex; align-items: center; justify-content: center;
    }
    .parada-pin { font-size: 14px; width: 14px; height: 14px; color: #7B1FA2; }
    .parada-desc { font-weight: 500; }

    /* === Modal de edição === */
    .modal-backdrop {
      position: fixed; inset: 0; background: rgba(0,0,0,.5);
      display: flex; align-items: center; justify-content: center; z-index: 1000;
    }
    .modal-card {
      background: white; border-radius: 12px; padding: 24px;
      max-width: 600px; width: 92%; max-height: 92vh; overflow-y: auto;
      box-shadow: 0 8px 32px rgba(0,0,0,.2);
    }
    .modal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px;
      h3 { font-size: 18px; font-weight: 700; margin: 0; color: #1A1A2E; } }
    .modal-body { margin-bottom: 16px; }
    .modal-footer { display: flex; justify-content: flex-end; gap: 8px; }
    .btn-cancelar { color: #1F3A5F !important; }
    .form-grid { display: grid; grid-template-columns: repeat(2,1fr); gap: 12px;
                 .span-2 { grid-column: 1/-1; } }
    .conducao-propria {
      grid-column: 1/-1;
      display: flex; flex-direction: column; gap: 10px;
      background: #FAFAFC; border: 1px solid #E0E0E8; border-radius: 10px; padding: 12px 16px;
      .campo-sei { width: 100%; }
    }
    .erro-box { display: flex; align-items: center; gap: 8px; margin-top: 12px;
      background: #FFEBEE; border: 1px solid #FFCDD2; border-radius: 8px; padding: 10px 12px;
      mat-icon { color: #C62828; font-size: 18px; width: 18px; height: 18px; }
      span { font-size: 13px; color: #B71C1C; } }

    /* === Paradas no modal === */
    .paradas-section {
      grid-column: 1/-1;
      background: #FAFAFC; border: 1px solid #E8E8F0; border-radius: 10px; padding: 12px;
    }
    .paradas-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
    .paradas-titulo {
      display: flex; align-items: center; gap: 6px;
      font-size: 13px; font-weight: 600; color: #1A1A2E;
      mat-icon { font-size: 18px; width: 18px; height: 18px; color: #7B1FA2; }
      .paradas-count {
        background: #7B1FA2; color: white; font-size: 10px; font-weight: 700;
        padding: 2px 7px; border-radius: 10px; margin-left: 2px;
      }
    }
    .btn-add-parada { font-size: 12px; color: #1F3A5F !important; border-color: #1F3A5F !important;
      mat-icon { font-size: 18px; width: 18px; height: 18px; margin-right: 4px; color: #1F3A5F !important; } }
    .paradas-hint { font-size: 12px; color: #7A8A97; margin: 4px 0 0; line-height: 1.4; }
    .paradas-lista-edit { display: flex; flex-direction: column; gap: 8px; margin-top: 8px; }
    .parada-item-edit {
      display: flex; align-items: center; gap: 8px;
      background: white; border: 1px solid #E0E0E8; border-radius: 8px; padding: 4px 8px 4px 4px;
    }
    .parada-ordem {
      width: 26px; height: 26px; border-radius: 50%; background: #7B1FA2; color: white;
      display: flex; align-items: center; justify-content: center; flex-shrink: 0;
      font-size: 12px; font-weight: 700;
    }
    .parada-input { flex: 1; }

    /* Esta página é sempre clara, mas o texto interno dos componentes
       Material herda a cor do tema global — que fica branca quando o app
       está em modo escuro, sumindo em cima do fundo branco fixo daqui.
       Força a legibilidade independente do tema (mesmo ajuste do
       nova-solicitacao.component.ts). */
    ::ng-deep .mat-mdc-form-field-label,
    ::ng-deep .mdc-floating-label {
      color: #5C6370 !important;
    }
    ::ng-deep .mdc-text-field__input,
    ::ng-deep .mat-mdc-input-element,
    ::ng-deep .mat-mdc-select-value-text {
      color: #1A1A2E !important;
    }
    ::ng-deep .mdc-text-field__input::placeholder,
    ::ng-deep .mat-mdc-input-element::placeholder {
      color: #9E9E9E !important;
      -webkit-text-fill-color: #9E9E9E !important;
    }
    ::ng-deep .mat-mdc-select-arrow svg {
      fill: #5C6370 !important;
    }
    ::ng-deep .mat-datepicker-toggle .mat-mdc-icon-button .mat-icon {
      color: #5C6370 !important;
    }
    ::ng-deep .mdc-checkbox__background {
      border-color: #9E9E9E !important;
    }
    ::ng-deep .mat-mdc-checkbox label,
    ::ng-deep .mat-mdc-checkbox .mdc-form-field {
      color: #2C3E50 !important;
    }
    ::ng-deep .mat-mdc-form-field-hint-wrapper {
      color: #EF6C00 !important;
      font-weight: 600;
    }

    @media (max-width: 480px) {
      .form-grid { grid-template-columns: 1fr !important; }
      .paradas-header { flex-direction: column; align-items: stretch; gap: 8px; }
      .btn-add-parada { width: 100%; }
    }
  `]
})
export class MinhasSolicitacoesComponent implements OnInit {
  carregando = signal(true);
  salvando = signal(false);
  erro = signal<string | null>(null);
  solicitacoes = signal<SolicitacaoViagem[]>([]);
  editando = signal<SolicitacaoViagem | null>(null);

  editForm = {
    origem: '', destino: '', tipoUso: 'CARGA' as TipoUso,
    tipoTrajeto: 'INTERMUNICIPAL' as TipoTrajeto,
    kgCarga: null as number | null, qtdPassageiros: null as number | null,
    dataViagem: null as Date | null,
    conduzidoPeloSolicitante: false, documentoSei: ''
  };

  /** Paradas em edição no modal (mesma estrutura do novo-solicitacao). */
  editParadas = signal<{ descricao: string }[]>([]);

  /** Limite de paradas no modal — alinhado com backend (não exibido na UI). */
  podeAdicionarParadaEdicao = computed(() => this.editParadas().length < LIMITE_PARADAS);

  constructor(
    private svc: SolicitacaoService,
    private snack: MatSnackBar,
    public authService: AuthService
  ) {}

  ngOnInit(): void { this.carregar(); }

  carregar(): void {
    this.carregando.set(true);
    this.svc.listarMinhas().subscribe({
      next: lista => { this.solicitacoes.set(lista); this.carregando.set(false); },
      error: () => { this.solicitacoes.set([]); this.carregando.set(false); }
    });
  }

  /** URBANA não tem antecedência mínima (só não pode ser no passado); INTERMUNICIPAL exige 3 dias. */
  dataMinimaDate(): Date {
    if (this.editForm.tipoTrajeto === 'URBANA') {
      const hoje = new Date();
      hoje.setHours(0, 0, 0, 0);
      return hoje;
    }
    return new Date(Date.now() + 3 * 86400000);
  }

  filtrarDatasPassadas = (d: Date | null): boolean => {
    if (!d) return false;
    const minima = this.dataMinimaDate();
    const dataZero = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const minimaZero = new Date(minima.getFullYear(), minima.getMonth(), minima.getDate()).getTime();
    return dataZero >= minimaZero;
  };

  /** Ao trocar o tipo de trajeto na edição, limpa a data se ela não satisfizer mais a regra. */
  onTipoTrajetoChangeEdicao(): void {
    if (this.editForm.dataViagem && !this.filtrarDatasPassadas(this.editForm.dataViagem)) {
      this.editForm.dataViagem = null;
    }
  }

  abrirEdicao(s: SolicitacaoViagem): void {
    this.editando.set(s);
    const dataViagem = s.dataViagem ? new Date(s.dataViagem + 'T00:00:00') : null;
    this.editForm = {
      origem: s.descricaoOrigem, destino: s.descricaoDestino,
      tipoUso: s.tipoUso, tipoTrajeto: s.tipoTrajeto ?? 'INTERMUNICIPAL', kgCarga: s.kgCarga ?? null,
      qtdPassageiros: s.qtdPassageiros ?? null, dataViagem: dataViagem,
      conduzidoPeloSolicitante: s.conduzidoPeloSolicitante ?? false,
      documentoSei: s.documentoSei ?? ''
    };
    // Carrega as paradas existentes para o form de edição (desconsiderando o id e ordem —
    // o backend recalcula a ordem pela posição na lista).
    this.editParadas.set(
      (s.paradas ?? []).map(p => ({ descricao: p.descricao }))
    );
    this.erro.set(null);
  }

  fecharEdicao(): void { this.editando.set(null); this.erro.set(null); }

  adicionarParadaEdicao(): void {
    if (!this.podeAdicionarParadaEdicao()) return;
    const lista = [...this.editParadas()];
    lista.push({ descricao: '' });
    this.editParadas.set(lista);
  }

  removerParadaEdicao(index: number): void {
    const lista = [...this.editParadas()];
    lista.splice(index, 1);
    this.editParadas.set(lista);
  }

  salvarEdicao(): void {
    const s = this.editando();
    if (!s?.id) return;
    this.erro.set(null);

    if (!this.editForm.origem || !this.editForm.destino) { this.erro.set('Origem e destino são obrigatórios.'); return; }
    if (!this.editForm.dataViagem) { this.erro.set('Informe a data da viagem.'); return; }
    const dataViagemStr = this.formatarData(this.editForm.dataViagem);
    if (!this.validarAntecedencia(dataViagemStr, this.editForm.tipoTrajeto)) {
      this.erro.set(this.editForm.tipoTrajeto === 'URBANA'
        ? 'Data da viagem não pode ser no passado.'
        : 'Solicitação intermunicipal deve ter antecedência mínima de 3 dias, em caso de imediações, por favor, contate o setor de transporte.');
      return;
    }
    if (this.editForm.conduzidoPeloSolicitante && !this.editForm.documentoSei.trim()) {
      this.erro.set('Informe o número do documento SEI que autoriza o uso do veículo para você mesmo dirigir.'); return;
    }

    // Filtra paradas vazias antes de enviar.
    const paradasLimpas: ParadaRequest[] = this.editParadas()
      .filter(p => p.descricao && p.descricao.trim())
      .map(p => ({ descricao: p.descricao.trim() }));

    const body: SolicitacaoViagemRequest = {
      descricaoOrigem: this.editForm.origem, descricaoDestino: this.editForm.destino,
      tipoUso: this.editForm.tipoUso, tipoTrajeto: this.editForm.tipoTrajeto, dataViagem: dataViagemStr,
      kgCarga: this.editForm.tipoUso === 'PASSAGEIRO' ? null : this.editForm.kgCarga,
      qtdPassageiros: this.editForm.tipoUso === 'CARGA' ? null : this.editForm.qtdPassageiros,
      conduzidoPeloSolicitante: this.editForm.conduzidoPeloSolicitante,
      documentoSei: this.editForm.conduzidoPeloSolicitante ? this.editForm.documentoSei.trim() : undefined,
      paradas: paradasLimpas
    };

    this.salvando.set(true);
    this.svc.editar(s.id, body).subscribe({
      next: () => {
        this.salvando.set(false);
        this.snack.open('Edição enviada! O admin avaliará a alteração.', '', { duration: 5000 });
        this.fecharEdicao();
        this.carregar();
      },
      error: (e) => {
        this.salvando.set(false);
        this.erro.set(e?.error?.mensagem ?? 'Erro ao editar solicitação.');
      }
    });
  }

  private formatarData(d: Date): string {
    const ano = d.getFullYear();
    const mes = String(d.getMonth() + 1).padStart(2, '0');
    const dia = String(d.getDate()).padStart(2, '0');
    return `${ano}-${mes}-${dia}`;
  }

  private validarAntecedencia(dataViagem: string, tipoTrajeto: TipoTrajeto): boolean {
    const hoje = new Date(); hoje.setHours(0,0,0,0);
    const data = new Date(dataViagem + 'T00:00:00');
    const dias = Math.floor((data.getTime() - hoje.getTime()) / 86400000);
    return tipoTrajeto === 'URBANA' ? dias >= 0 : dias >= 3;
  }

  chipClass(s: StatusSolicitacao): string { return s; }
  statusLabel(s: StatusSolicitacao): string {
    return { PENDENTE: 'Pendente', ACEITA: 'Aceita', RECUSADA: 'Recusada', EDITADA_PENDENTE: 'Edição Pendente' }[s];
  }
  tipoUsoLabel(t: string): string {
    return { CARGA: 'Carga', PASSAGEIRO: 'Passageiro', MISTO: 'Misto' }[t] ?? t;
  }
  tipoTrajetoLabel(t?: string): string {
    return { URBANA: 'Urbana', INTERMUNICIPAL: 'Intermunicipal' }[t ?? ''] ?? t ?? '';
  }
}
