import { Component, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatSelectModule } from '@angular/material/select';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { provideDatasBrasileiras } from '../../../core/date/br-date-adapter';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatAutocompleteModule, MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { Subject, of } from 'rxjs';
import { debounceTime, distinctUntilChanged, switchMap, catchError } from 'rxjs/operators';
import { GeoService, EnderecoSugestao } from '../../../core/services/geo.service';
import { SugestaoEnderecoComponent } from '../../../shared/components/sugestao-endereco/sugestao-endereco.component';
import { SolicitacaoService } from '../../../core/services/solicitacao.service';
import { TipoUso } from '../../../core/models/tarefa.model';
import { SolicitacaoViagemRequest, ParadaRequest, TipoTrajeto } from '../../../core/models/solicitacao.model';

const LIMITE_PARADAS = 20;

@Component({
  selector: 'app-nova-solicitacao',
  standalone: true,
  imports: [SugestaoEnderecoComponent, CommonModule, FormsModule, MatIconModule, MatButtonModule,
            MatInputModule, MatFormFieldModule, MatSelectModule, MatCheckboxModule,
            MatDatepickerModule, MatNativeDateModule,
            MatProgressSpinnerModule, MatSnackBarModule, MatAutocompleteModule],
  providers: [provideDatasBrasileiras()],
  template: `
    <div class="page">
      <div class="page-header">
        <button mat-icon-button (click)="voltar()"><mat-icon>arrow_back</mat-icon></button>
        <h2 class="page-title">Nova Solicitação de Viagem</h2>
      </div>

      <div class="form-card">
        <!-- TÍTULO: dados da viagem -->
        <div class="secao-titulo">
          <mat-icon>route</mat-icon> Dados da Viagem
        </div>

        <div class="form-grid">
          <mat-form-field appearance="outline" class="span-2">
            <mat-label>Origem *</mat-label>
            <input matInput [(ngModel)]="form.origem" [matAutocomplete]="autoOrigem"
                   (ngModelChange)="onOrigemInput($event)" placeholder="Digite o endereço de partida">
            <mat-autocomplete #autoOrigem="matAutocomplete" (optionSelected)="onOrigemSelecionada($event)">
              @for (s of sugestoesOrigem(); track s.descricao) {
                <mat-option [value]="s.descricao"><app-sugestao-endereco [s]="s" /></mat-option>
              }
            </mat-autocomplete>
            @if (geo.aviso()) { <mat-hint class="aviso-geo">{{ geo.aviso() }}</mat-hint> }
          </mat-form-field>

          <mat-form-field appearance="outline" class="span-2">
            <mat-label>Destino *</mat-label>
            <input matInput [(ngModel)]="form.destino" [matAutocomplete]="autoDestino"
                   (ngModelChange)="onDestinoInput($event)" placeholder="Digite o endereço de chegada">
            <mat-autocomplete #autoDestino="matAutocomplete" (optionSelected)="onDestinoSelecionada($event)">
              @for (s of sugestoesDestino(); track s.descricao) {
                <mat-option [value]="s.descricao"><app-sugestao-endereco [s]="s" /></mat-option>
              }
            </mat-autocomplete>
            @if (geo.aviso()) { <mat-hint class="aviso-geo">{{ geo.aviso() }}</mat-hint> }
          </mat-form-field>

          @if (calculandoKm() || kmEstimada() !== null) {
            <div class="info-distancia span-2">
              <mat-icon>straighten</mat-icon>
              @if (calculandoKm()) {
                <span>Calculando distância estimada…</span>
              } @else {
                <span>Distância estimada: <strong>{{ kmEstimada() | number:'1.0-1' }} km</strong>
                  @if (etaEstimado() !== null) { (~{{ etaEstimado() }} min de viagem) }
                  — o setor de transporte confirmará a KM final.</span>
              }
            </div>
          }

          <!-- PARADAS INTERMEDIÁRIAS -->
          <div class="paradas-section span-2">
            <div class="paradas-header">
              <div class="paradas-titulo">
                <mat-icon>add_road</mat-icon>
                <span>Paradas intermediárias</span>
                @if (paradas().length > 0) {
                  <span class="paradas-count">{{ paradas().length }}</span>
                }
              </div>
              @if (podeAdicionarParada()) {
                <button mat-stroked-button color="primary" type="button"
                        (click)="adicionarParada()" class="btn-add-parada">
                  <mat-icon>add_location_alt</mat-icon>
                  Adicionar parada
                </button>
              }
            </div>

            @if (paradas().length === 0) {
              <p class="paradas-hint">
                Adicione paradas entre a origem e o destino, se a viagem precisar passar em pontos intermediários.
              </p>
            } @else {
              <div class="paradas-lista">
                @for (p of paradas(); track $index) {
                  <div class="parada-item">
                    <div class="parada-ordem">{{ $index + 1 }}</div>
                    <mat-form-field appearance="outline" class="parada-input">
                      <mat-label>Endereço da parada *</mat-label>
                      <input matInput [(ngModel)]="p.descricao"
                             [matAutocomplete]="autoParada"
                             (ngModelChange)="onParadaInput($index, $event)"
                             placeholder="Digite o endereço da parada">
                      <mat-autocomplete #autoParada="matAutocomplete"
                                        (optionSelected)="onParadaSelecionada($index, $event)">
                        @for (s of sugestoesParada($index); track s.descricao) {
                          <mat-option [value]="s.descricao"><app-sugestao-endereco [s]="s" /></mat-option>
                        }
                      </mat-autocomplete>
            @if (geo.aviso()) { <mat-hint class="aviso-geo">{{ geo.aviso() }}</mat-hint> }
                    </mat-form-field>
                    <button mat-icon-button type="button" color="warn"
                            (click)="removerParada($index)" title="Remover parada">
                      <mat-icon>close</mat-icon>
                    </button>
                  </div>
                }
              </div>
            }
          </div>

          <mat-form-field appearance="outline">
            <mat-label>Tipo de Trajeto *</mat-label>
            <mat-select [(ngModel)]="form.tipoTrajeto" (ngModelChange)="onTipoTrajetoChange()">
              <mat-option value="URBANA">Urbana</mat-option>
              <mat-option value="INTERMUNICIPAL">Intermunicipal</mat-option>
            </mat-select>
            <mat-hint>{{ form.tipoTrajeto === 'URBANA' ? 'Sem antecedência mínima' : 'Exige antecedência mínima de 3 dias' }}</mat-hint>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Tipo de Carga *</mat-label>
            <mat-select [(ngModel)]="form.tipoUso">
              <mat-option value="CARGA">Carga</mat-option>
              <mat-option value="PASSAGEIRO">Passageiro</mat-option>
              <mat-option value="MISTO">Misto (carga + passageiros)</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline">
            <mat-label>Data da Viagem *</mat-label>
            <input matInput [matDatepicker]="picker" [(ngModel)]="form.dataViagem"
                   [min]="dataMinima()" [matDatepickerFilter]="filtrarDatasPassadas">
            <mat-datepicker-toggle matSuffix [for]="picker"></mat-datepicker-toggle>
            <mat-datepicker #picker></mat-datepicker>
            <mat-hint>{{ form.tipoTrajeto === 'URBANA' ? 'Sem antecedência mínima' : 'Mínimo 3 dias de antecedência' }}</mat-hint>
          </mat-form-field>

          <!-- CONDUÇÃO PRÓPRIA -->
          <div class="conducao-propria span-2">
            <mat-checkbox [(ngModel)]="form.conduzidoPeloSolicitante" color="primary">
              Vou dirigir eu mesmo (sem motorista atribuído)
            </mat-checkbox>
            @if (form.conduzidoPeloSolicitante) {
              <mat-form-field appearance="outline" class="campo-sei">
                <mat-label>Documento SEI *</mat-label>
                <input matInput [(ngModel)]="form.documentoSei"
                       placeholder="Ex: 00000.000000/2026-00">
                <mat-hint>Número do documento SEI que autoriza o uso do veículo por você.</mat-hint>
              </mat-form-field>
            }
          </div>

          <!-- CAMPOS CONDICIONAIS POR TIPO -->
          @if (form.tipoUso === 'CARGA') {
            <mat-form-field appearance="outline" class="span-2">
              <mat-label>Peso da Carga (kg) *</mat-label>
              <input matInput type="number" min="0.01" step="0.01" [(ngModel)]="form.kgCarga"
                     placeholder="Ex: 250.5">
            </mat-form-field>
          }

          @if (form.tipoUso === 'PASSAGEIRO') {
            <mat-form-field appearance="outline" class="span-2">
              <mat-label>Quantidade de Passageiros *</mat-label>
              <input matInput type="number" min="1" step="1" [(ngModel)]="form.qtdPassageiros"
                     placeholder="Ex: 4">
            </mat-form-field>
          }

          @if (form.tipoUso === 'MISTO') {
            <div class="abas-misto span-2">
              <div class="abas-header">
                <button type="button" class="aba-btn" [class.active]="abaMisto() === 'passageiros'"
                        (click)="abaMisto.set('passageiros')">
                  <mat-icon>groups</mat-icon> Passageiros
                </button>
                <button type="button" class="aba-btn" [class.active]="abaMisto() === 'carga'"
                        (click)="abaMisto.set('carga')">
                  <mat-icon>scale</mat-icon> Carga
                </button>
              </div>

              @if (abaMisto() === 'passageiros') {
                <mat-form-field appearance="outline" class="span-2">
                  <mat-label>Quantidade de Passageiros *</mat-label>
                  <input matInput type="number" min="1" step="1" [(ngModel)]="form.qtdPassageiros"
                         placeholder="Ex: 4">
                </mat-form-field>
              }

              @if (abaMisto() === 'carga') {
                <mat-form-field appearance="outline" class="span-2">
                  <mat-label>Peso da Carga (kg) *</mat-label>
                  <input matInput type="number" min="0.01" step="0.01" [(ngModel)]="form.kgCarga"
                         placeholder="Ex: 250.5">
                </mat-form-field>
              }
            </div>
          }

          <!-- OBSERVAÇÕES: logo abaixo dos campos de peso/passageiros -->
          <div class="aba-observacoes span-2">
            <mat-form-field appearance="outline" class="campo-observacoes">
              <mat-label>Observações</mat-label>
              <textarea matInput rows="4" maxlength="1000" [(ngModel)]="form.observacoes"
                        placeholder="Ex: material frágil, precisa de ajudante para carregar, o contato no destino é o Sr. João (99999-9999), horário de chegada preferencial..."></textarea>
              <mat-hint>Opcional — {{ form.observacoes.length }}/1000</mat-hint>
            </mat-form-field>

            <div class="info-observacoes">
              <mat-icon>info</mat-icon>
              <span>Estas observações ficam visíveis para a equipe de transporte na análise da
                    solicitação e são repassadas ao motorista na viagem.</span>
            </div>
          </div>
        </div>

        @if (erro()) {
          <div class="erro-box">
            <mat-icon>error_outline</mat-icon>
            <span>{{ erro() }}</span>
          </div>
        }

        <div class="form-actions">
          <button mat-stroked-button class="btn-cancelar" (click)="voltar()">Cancelar</button>
          <button mat-raised-button color="primary" class="btn-enviar" (click)="enviar()" [disabled]="salvando()">
            {{ salvando() ? 'Enviando...' : 'Enviar Solicitação' }}
          </button>
        </div>
      </div>

      <div class="info-antecedencia">
        <mat-icon>info</mat-icon>
        <span>Solicitações devem ter antecedência mínima de 3 dias. Em caso de imediações, contate o setor de transporte.</span>
      </div>
    </div>
  `,
  styles: [`
    /* PÁGINA COM VISUAL CLARO E HARMONIZADO */
    .page {
      max-width: 600px;
      margin: 0 auto;
      background-color: #FAF8F4 !important;
      color: #2C3E50 !important;
      padding: 16px;
    }

    .page-header {
      display: flex;
      align-items: center;
      gap: 8px;
      margin-bottom: 20px;
    }

    .page-header button {
      color: #1F3A5F !important;
    }

    .page-title {
      font-size: 20px;
      font-weight: 700;
      color: #1F3A5F !important;
      margin: 0;
    }

    .form-card {
      background: #ffffff !important;
      border-radius: 12px;
      padding: 24px;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08) !important;
      margin-bottom: 16px;
      border: 1px solid #D1D5DB !important;
      border-left: 4px solid #1F3A5F !important; /* Azul institucional padrão */
    }

    .form-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 12px;
      .span-2 { grid-column: 1/-1; }
    }

    .secao-titulo {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 15px;
      font-weight: 700;
      color: #1F3A5F;
      border-bottom: 1px solid #E0E0E0;
      padding-bottom: 10px;
      margin-bottom: 16px;
      mat-icon { font-size: 20px; width: 20px; height: 20px; color: #1F3A5F; }
    }

    .aba-observacoes {
      display: flex;
      flex-direction: column;
      gap: 12px;
      .campo-observacoes { width: 100%; }
      textarea { resize: vertical; }
    }

    .info-observacoes {
      display: flex;
      align-items: flex-start;
      gap: 8px;
      background: #E3F2FD !important;
      border: 1px solid #90CAF9 !important;
      border-radius: 8px;
      padding: 12px;
      mat-icon { color: #1F3A5F !important; font-size: 18px; width: 18px; height: 18px; flex-shrink: 0; }
      span { font-size: 12px; color: #14263F !important; line-height: 1.4; }
    }

    .aba-btn {
      display: flex;
      align-items: center;
      gap: 6px;
      background: none;
      border: none;
      cursor: pointer;
      padding: 10px 16px;
      font-size: 13px;
      font-weight: 600;
      color: #5C6370;
      border-bottom: 2px solid transparent;
      mat-icon { font-size: 18px; width: 18px; height: 18px; }
      &.active { color: #1F3A5F; border-bottom-color: #1F3A5F; }
      &:hover { color: #1F3A5F; }
    }

    .abas-misto {
      grid-column: 1/-1;
      .abas-header {
        display: flex;
        gap: 8px;
        border-bottom: 1px solid #E0E0E0;
        margin-bottom: 12px;
      }
    }

    .conducao-propria {
      display: flex;
      flex-direction: column;
      gap: 10px;
      background: #F8F9FA !important;
      border: 1px solid #D1D5DB !important;
      border-radius: 10px;
      padding: 12px 16px;
      .campo-sei { width: 100%; }
    }

    .paradas-section {
      grid-column: 1/-1;
      background: #F8F9FA !important;
      border: 1px solid #D1D5DB !important;
      border-radius: 10px;
      padding: 16px;
      margin-top: 4px;
    }

    .paradas-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 10px;
    }

    .paradas-titulo {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 13px;
      font-weight: 600;
      color: #1F3A5F !important;
      mat-icon { font-size: 18px; width: 18px; height: 18px; color: #1F3A5F; }
      .paradas-count {
        background: #1F3A5F;
        color: #ffffff;
        font-size: 10px;
        font-weight: 700;
        padding: 2px 7px;
        border-radius: 10px;
        margin-left: 2px;
      }
    }

    .btn-add-parada {
      font-size: 12px;
      color: #1F3A5F !important;
      border-color: #1F3A5F !important;
      mat-icon { font-size: 18px; width: 18px; height: 18px; margin-right: 4px; color: #1F3A5F !important; }
    }

    .paradas-hint {
      font-size: 12px;
      color: #5C6370 !important;
      margin: 4px 0 0;
      line-height: 1.4;
    }

    .paradas-lista {
      display: flex;
      flex-direction: column;
      gap: 8px;
      margin-top: 6px;
    }

    .parada-item {
      display: flex;
      align-items: center;
      gap: 8px;
      background: #ffffff !important;
      border: 1px solid #D1D5DB !important;
      border-radius: 8px;
      padding: 4px 8px 4px 4px;
    }

    .parada-ordem {
      width: 26px;
      height: 26px;
      border-radius: 50%;
      background: #1F3A5F;
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
      font-size: 12px;
      font-weight: 700;
    }

    .parada-input { flex: 1; }
    .parada-item button { flex-shrink: 0; }

    .erro-box {
      display: flex;
      align-items: center;
      gap: 8px;
      background: #FFEBEE !important;
      border: 1px solid #FFCDD2 !important;
      border-radius: 8px;
      padding: 12px;
      margin-top: 16px;
      mat-icon { color: #C62828 !important; flex-shrink: 0; }
      span { font-size: 13px; color: #B71C1C !important; }
    }

    .form-actions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
      margin-top: 16px;
    }

    .btn-enviar {
      background-color: #1F3A5F !important;
      color: #ffffff !important;
    }

    .btn-cancelar {
      color: #1F3A5F !important;
      border-color: #D1D5DB !important;
    }

    ::ng-deep .mat-mdc-form-field-hint-wrapper {
      color: #EF6C00 !important;
      font-weight: 600;
    }

    /* Esta página é sempre clara (ver comentário no topo do styles), mas o
       texto interno dos componentes Material herda a cor do tema global —
       que fica branca quando o app está em modo escuro, sumindo em cima do
       fundo branco fixo daqui. Força a legibilidade independente do tema. */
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

    .info-distancia {
      display: flex;
      align-items: center;
      gap: 8px;
      background: #E8F5E9 !important;
      border: 1px solid #A5D6A7 !important;
      border-radius: 8px;
      padding: 10px 12px;
      mat-icon { color: #2E7D32 !important; font-size: 18px; width: 18px; height: 18px; flex-shrink: 0; }
      span { font-size: 12px; color: #1B5E20 !important; line-height: 1.4; }
      strong { font-weight: 700; }
    }

    .info-antecedencia {
      display: flex;
      align-items: center;
      gap: 8px;
      background: #FFF3E0 !important;
      border: 1px solid #FFB74D !important;
      border-radius: 8px;
      padding: 12px;
      mat-icon { color: #EF6C00 !important; font-size: 18px; width: 18px; height: 18px; flex-shrink: 0; }
      span { font-size: 12px; color: #E65100 !important; line-height: 1.4; font-weight: 600; }
    }

    @media (max-width: 480px) {
      .page { padding: 0; }
      .form-card { padding: 16px; }
      .form-grid { grid-template-columns: 1fr !important; }
      .aba-btn { padding: 8px 10px; font-size: 12px; }
      .form-actions { flex-direction: column; }
      .form-actions button { width: 100%; }
      .paradas-header { flex-direction: column; align-items: stretch; gap: 8px; }
      .btn-add-parada { width: 100%; }
    }
  `]
})
export class NovaSolicitacaoComponent {
  salvando = signal(false);
  erro = signal<string | null>(null);
  abaMisto = signal<'passageiros' | 'carga'>('passageiros');

  form = {
    origem: '',
    destino: '',
    tipoUso: 'CARGA' as TipoUso,
    tipoTrajeto: 'INTERMUNICIPAL' as TipoTrajeto,
    qtdPassageiros: null as number | null,
    kgCarga: null as number | null,
    dataViagem: null as Date | null,
    observacoes: '',
    conduzidoPeloSolicitante: false,
    documentoSei: ''
  };

  paradas = signal<{ descricao: string }[]>([]);

  podeAdicionarParada = computed(() => this.paradas().length < LIMITE_PARADAS);

  sugestoesOrigem = signal<EnderecoSugestao[]>([]);
  sugestoesDestino = signal<EnderecoSugestao[]>([]);
  sugestoesPorParada = signal<Record<number, EnderecoSugestao[]>>({});
  kmEstimada = signal<number | null>(null);
  etaEstimado = signal<number | null>(null);
  calculandoKm = signal(false);
  private origemSelecionada: EnderecoSugestao | null = null;
  private destinoSelecionada: EnderecoSugestao | null = null;
  private origemInput$ = new Subject<string>();
  private destinoInput$ = new Subject<string>();
  private paradasInput$ = new Map<number, Subject<string>>();

  onOrigemInput(valor: string): void {
    this.origemSelecionada = null;
    this.kmEstimada.set(null);
    this.etaEstimado.set(null);
    this.origemInput$.next(valor ?? '');
  }

  onDestinoInput(valor: string): void {
    this.destinoSelecionada = null;
    this.kmEstimada.set(null);
    this.etaEstimado.set(null);
    this.destinoInput$.next(valor ?? '');
  }

  onOrigemSelecionada(e: MatAutocompleteSelectedEvent): void {
    const desc = e.option.value as string;
    this.origemSelecionada = this.sugestoesOrigem().find(s => s.descricao === desc) ?? null;
    this.estimarDistancia();
  }

  onDestinoSelecionada(e: MatAutocompleteSelectedEvent): void {
    const desc = e.option.value as string;
    this.destinoSelecionada = this.sugestoesDestino().find(s => s.descricao === desc) ?? null;
    this.estimarDistancia();
  }

  sugestoesParada(index: number): EnderecoSugestao[] {
    return this.sugestoesPorParada()[index] ?? [];
  }

  onParadaInput(index: number, valor: string): void {
    let sub$ = this.paradasInput$.get(index);
    if (!sub$) {
      sub$ = new Subject<string>();
      this.paradasInput$.set(index, sub$);
      sub$.pipe(
        debounceTime(400),
        distinctUntilChanged(),
        switchMap(q => this.geo.sugerir(q))
      ).subscribe(lista => {
        const atual = { ...this.sugestoesPorParada() };
        atual[index] = lista;
        this.sugestoesPorParada.set(atual);
      });
    }
    sub$.next(valor ?? '');
  }

  onParadaSelecionada(index: number, e: MatAutocompleteSelectedEvent): void {
    const desc = e.option.value as string;
    const parada = this.paradas()[index];
    if (parada) {
      parada.descricao = desc;
    }
  }

  adicionarParada(): void {
    if (!this.podeAdicionarParada()) return;
    const lista = [...this.paradas()];
    lista.push({ descricao: '' });
    this.paradas.set(lista);
  }

  removerParada(index: number): void {
    const lista = [...this.paradas()];
    lista.splice(index, 1);
    this.paradas.set(lista);
    const sugestoes = { ...this.sugestoesPorParada() };
    delete sugestoes[index];
    this.sugestoesPorParada.set(sugestoes);
    this.paradasInput$.delete(index);
  }

  private estimarDistancia(): void {
    if (!this.origemSelecionada || !this.destinoSelecionada) return;
    this.calculandoKm.set(true);
    this.geo.calcularRota(this.origemSelecionada, this.destinoSelecionada).subscribe({
      next: r => {
        this.kmEstimada.set(r.kmEsperada);
        this.etaEstimado.set(r.etaMinutos);
        this.calculandoKm.set(false);
      },
      error: () => this.calculandoKm.set(false)
    });
  }

  /** URBANA não tem antecedência mínima (só não pode ser no passado); INTERMUNICIPAL exige 3 dias. */
  dataMinima(): Date {
    if (this.form.tipoTrajeto === 'URBANA') {
      const hoje = new Date();
      hoje.setHours(0, 0, 0, 0);
      return hoje;
    }
    return new Date(Date.now() + 3 * 86400000);
  }

  /** Ao trocar o tipo de trajeto, limpa a data se ela não satisfizer mais a nova regra de antecedência. */
  onTipoTrajetoChange(): void {
    if (this.form.dataViagem && !this.filtrarDatasPassadas(this.form.dataViagem)) {
      this.form.dataViagem = null;
    }
  }

  filtrarDatasPassadas = (d: Date | null): boolean => {
    if (!d) return false;
    const minima = this.dataMinima();
    const dataZero = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const minimaZero = new Date(minima.getFullYear(), minima.getMonth(), minima.getDate()).getTime();
    return dataZero >= minimaZero;
  };

  constructor(
    private svc: SolicitacaoService,
    readonly geo: GeoService,
    private router: Router,
    private snack: MatSnackBar
  ) {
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

  voltar(): void {
    this.router.navigate(['/solicitante/solicitacoes']);
  }

  private formatarData(d: Date): string {
    const ano = d.getFullYear();
    const mes = String(d.getMonth() + 1).padStart(2, '0');
    const dia = String(d.getDate()).padStart(2, '0');
    return `${ano}-${mes}-${dia}`;
  }

  private falhar(mensagem: string): void {
    this.erro.set(mensagem);
  }

  enviar(): void {
    this.erro.set(null);

    if (!this.form.origem || !this.form.destino) {
      this.falhar('Origem e destino são obrigatórios.');
      return;
    }
    if (!this.form.dataViagem) {
      this.falhar('Informe a data da viagem.');
      return;
    }
    const dataViagemStr = this.formatarData(this.form.dataViagem);
    if (!this.validarAntecedencia(dataViagemStr, this.form.tipoTrajeto)) {
      this.falhar(this.form.tipoTrajeto === 'URBANA'
        ? 'Data da viagem não pode ser no passado.'
        : 'Solicitação intermunicipal deve ter antecedência mínima de 3 dias, em caso de imediações, por favor, contate o setor de transporte.');
      return;
    }
    if (this.form.tipoUso === 'CARGA' && (!this.form.kgCarga || this.form.kgCarga <= 0)) {
      this.falhar('Para tipo CARGA, informe o peso em kg.');
      return;
    }
    if (this.form.tipoUso === 'PASSAGEIRO' && (!this.form.qtdPassageiros || this.form.qtdPassageiros <= 0)) {
      this.falhar('Para tipo PASSAGEIRO, informe a quantidade de passageiros.');
      return;
    }
    if (this.form.tipoUso === 'MISTO') {
      if (!this.form.qtdPassageiros || this.form.qtdPassageiros <= 0) {
        this.falhar('Para tipo MISTO, informe a quantidade de passageiros (aba Passageiros).');
        return;
      }
      if (!this.form.kgCarga || this.form.kgCarga <= 0) {
        this.falhar('Para tipo MISTO, informe o peso da carga (aba Carga).');
        return;
      }
    }
    if (this.form.conduzidoPeloSolicitante && !this.form.documentoSei.trim()) {
      this.falhar('Informe o número do documento SEI que autoriza o uso do veículo para você mesmo dirigir.');
      return;
    }

    const paradasLimpas: ParadaRequest[] = this.paradas()
      .filter(p => p.descricao && p.descricao.trim())
      .map(p => ({ descricao: p.descricao.trim() }));

    const body: SolicitacaoViagemRequest = {
      descricaoOrigem: this.form.origem,
      descricaoDestino: this.form.destino,
      tipoUso: this.form.tipoUso,
      tipoTrajeto: this.form.tipoTrajeto,
      qtdPassageiros: this.form.tipoUso === 'CARGA' ? null : this.form.qtdPassageiros,
      kgCarga: this.form.tipoUso === 'PASSAGEIRO' ? null : this.form.kgCarga,
      dataViagem: dataViagemStr,
      observacoes: this.form.observacoes.trim() || undefined,
      conduzidoPeloSolicitante: this.form.conduzidoPeloSolicitante,
      documentoSei: this.form.conduzidoPeloSolicitante ? this.form.documentoSei.trim() : undefined,
      paradas: paradasLimpas.length > 0 ? paradasLimpas : []
    };

    this.salvando.set(true);
    this.svc.criar(body).subscribe({
      next: () => {
        this.salvando.set(false);
        this.snack.open('A equipe de transporte avaliará sua solicitação.', '', { duration: 5000 });
        this.router.navigate(['/solicitante/solicitacoes']);
      },
      error: (e) => {
        this.salvando.set(false);
        this.erro.set(e?.error?.mensagem ?? 'Erro ao enviar solicitação. Tente novamente.');
      }
    });
  }

  private validarAntecedencia(dataViagem: string, tipoTrajeto: TipoTrajeto): boolean {
    const hoje = new Date();
    hoje.setHours(0, 0, 0, 0);
    const data = new Date(dataViagem + 'T00:00:00');
    const diffMs = data.getTime() - hoje.getTime();
    const diffDias = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    return tipoTrajeto === 'URBANA' ? diffDias >= 0 : diffDias >= 3;
  }
}