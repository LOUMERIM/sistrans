import { Component, OnInit, OnDestroy, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatMenuModule } from '@angular/material/menu';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { catchError, of, timer, Subscription } from 'rxjs';
import { VeiculoService } from '../../../core/services/veiculo.service';
import { TarefaService } from '../../../core/services/tarefa.service';
import { MotoristaService } from '../../../core/services/motorista.service';
import { SolicitacaoService } from '../../../core/services/solicitacao.service';
import { OcorrenciaService } from '../../../core/services/ocorrencia.service';
import { ManutencaoService } from '../../../core/services/manutencao.service';
import { ConsumoService } from '../../../core/services/consumo.service';
import { Manutencao } from '../../../core/models/manutencao.model';
import { GastoConsumo } from '../../../core/models/consumo.model';
import { Veiculo } from '../../../core/models/veiculo.model';
import { Tarefa } from '../../../core/models/tarefa.model';
import { DocumentoVeiculoService } from '../../../core/services/documento-veiculo.service';

import { ImportacaoService, ResultadoImportacao } from '../../../core/services/importacao.service';
import { decodificarTexto, lerCsv } from '../../../core/importacao/planilha';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, MatIconModule, MatButtonModule,
            MatProgressSpinnerModule, MatTooltipModule, MatCheckboxModule, MatMenuModule, MatSnackBarModule],
  template: `
    <div class="page-header">
      <div>
        <h1>Dashboard</h1>
        <p>Visão geral da frota e operações</p>
      </div>
      <div class="header-actions">
        <button mat-raised-button (click)="abrirImportModal()" class="btn-importar">
          <mat-icon>upload</mat-icon> Importar
        </button>
        <button mat-raised-button (click)="abrirExportModal()" class="btn-exportar">
          <mat-icon>download</mat-icon> Exportar
        </button>
        <div class="refresh-zone">
          <span class="last-update" matTooltip="Atualização automática a cada 30s">
            <mat-icon>schedule</mat-icon>
            Atualizado {{ ultimaAtualizacao() | date:'HH:mm:ss' }}
          </span>
          <button mat-icon-button (click)="recarregar()" matTooltip="Atualizar agora">
            <mat-icon>refresh</mat-icon>
          </button>
          <span class="live-dot" matTooltip="Tempo real ativo"></span>
        </div>
      </div>
    </div>

    <!-- MODAL DE EXPORTAÇÃO -->
    @if (exportModalAberto()) {
      <div class="modal-backdrop" (click)="fecharExportModal()">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>Exportar Relatórios</h3>
            <button mat-icon-button (click)="fecharExportModal()"><mat-icon>close</mat-icon></button>
          </div>
          <div class="modal-body">
            <div class="modal-section">
              <div class="modal-section-title">1. Selecione os relatórios</div>
              <div class="checks-grid">
                <mat-checkbox [(ngModel)]="exportSel.todos" (change)="toggleTodos($event)" class="check-all">Selecionar Todos</mat-checkbox>
                <div class="checks-divider"></div>
                <mat-checkbox [(ngModel)]="exportSel.km">Relatório de KM</mat-checkbox>
                <mat-checkbox [(ngModel)]="exportSel.manutencoes">Manutenções</mat-checkbox>
                <mat-checkbox [(ngModel)]="exportSel.combustivel">Combustível</mat-checkbox>
                <mat-checkbox [(ngModel)]="exportSel.tarefas">Histórico de Viagens</mat-checkbox>
              </div>
            </div>
            <div class="modal-section">
              <div class="modal-section-title">2. Formato</div>
              <div class="fmt-grid">
                <button mat-stroked-button [class.active]="exportFormato() === 'csv'" (click)="exportFormato.set('csv')" class="fmt-btn">
                  <mat-icon>description</mat-icon> CSV
                </button>
                <button mat-stroked-button [class.active]="exportFormato() === 'xlsx'" (click)="exportFormato.set('xlsx')" class="fmt-btn">
                  <mat-icon>grid_on</mat-icon> Planilha
                </button>
                <button mat-stroked-button [class.active]="exportFormato() === 'pdf'" (click)="exportFormato.set('pdf')" class="fmt-btn">
                  <mat-icon>picture_as_pdf</mat-icon> PDF
                </button>
              </div>
            </div>
          </div>
          <div class="modal-footer">
            <button mat-button (click)="fecharExportModal()">Cancelar</button>
            <button mat-raised-button color="primary" (click)="confirmarExport()"
                    [disabled]="!exportSel.km && !exportSel.manutencoes && !exportSel.combustivel && !exportSel.tarefas">
              <mat-icon>download</mat-icon> Exportar
            </button>
          </div>
        </div>
      </div>
    }

    <!-- MODAL DE IMPORTAÇÃO -->
    @if (importModalAberto()) {
      <div class="modal-backdrop" (click)="fecharImportModal()">
        <div class="modal-card" (click)="$event.stopPropagation()">
          <div class="modal-header">
            <h3>Importar Planilha</h3>
            <button mat-icon-button (click)="fecharImportModal()"><mat-icon>close</mat-icon></button>
          </div>
          <div class="modal-body">
            <div class="modal-section">
              <div class="modal-section-title">1. Tipo de dado</div>
              <div class="fmt-grid">
                <button mat-stroked-button [class.active]="importTipo() === 'veiculos'" (click)="importTipo.set('veiculos')" class="fmt-btn">
                  <mat-icon>directions_car</mat-icon> Veículos
                </button>
                <button mat-stroked-button [class.active]="importTipo() === 'motoristas'" (click)="importTipo.set('motoristas')" class="fmt-btn">
                  <mat-icon>people</mat-icon> Motoristas
                </button>
                <button mat-stroked-button [class.active]="importTipo() === 'manutencoes'" (click)="importTipo.set('manutencoes')" class="fmt-btn">
                  <mat-icon>build</mat-icon> Manutenções
                </button>
                <button mat-stroked-button [class.active]="importTipo() === 'combustivel'" (click)="importTipo.set('combustivel')" class="fmt-btn">
                  <mat-icon>local_gas_station</mat-icon> Combustível
                </button>
              </div>
            </div>
            <div class="modal-section">
              <div class="modal-section-title">2. Formato do arquivo</div>
              <div class="fmt-grid">
                <button mat-stroked-button [class.active]="importFormato() === 'csv'" (click)="importFormato.set('csv')" class="fmt-btn">
                  <mat-icon>description</mat-icon> CSV
                </button>
                <button mat-stroked-button disabled class="fmt-btn" title="Salve a planilha como CSV (separado por ponto e vírgula) para importar">
                  <mat-icon>grid_on</mat-icon> XLSX
                </button>
              </div>
            </div>
            <div class="modal-section">
              <div class="modal-section-title">3. Selecione o arquivo</div>
              <div class="file-zone">
                <input type="file" #fileInput accept=".csv,text/csv" (change)="onFileSelected($event)" style="display:none" />
                <button mat-stroked-button (click)="fileInput.click()" class="fmt-btn">
                  <mat-icon>attach_file</mat-icon> Escolher Arquivo
                </button>
                @if (importFileName()) {
                  <span class="file-ok"><mat-icon>check_circle</mat-icon> {{ importFileName() }}</span>
                }
              </div>
            </div>
            <div class="modal-section">
              <div class="modal-section-title">Colunas esperadas:</div>
              <div class="format-info">
                @if (importTipo() === 'veiculos') {
                  <code>placa;modelo;marca;ano_fabricacao;tipo_uso;capacidade;status;quilometragem_atual</code>
                } @if (importTipo() === 'motoristas') {
                  <code>nome;cnh;categoria_cnh;validade_cnh;telefone;email;tipo_contrato;data_inicio_contrato;data_fim_contrato</code>
                } @if (importTipo() === 'manutencoes') {
                  <code>placa_veiculo;data_manutencao;tipo_manutencao;descricao;valor_total;oficina;km_na_manutencao</code>
                } @if (importTipo() === 'combustivel') {
                  <code>placa_veiculo;tipo_combustivel;litros_kwh;valor_unitario;valor_total;posto_local</code>
                }
              </div>
              <p class="import-hint">A primeira linha é o cabeçalho, com os nomes acima (a ordem das colunas não importa; telefone, ano, status, KM e
                datas marcadas como opcionais podem faltar). Separador ponto e vírgula (;); datas em aaaa-mm-dd ou dd/mm/aaaa; decimais com vírgula ou ponto.
                Para XLSX, salve a planilha como CSV.</p>
              @if (importTipo() === 'veiculos') {
                <p class="import-hint">tipo_uso: CARGA, PASSAGEIRO ou MISTO. status (opcional): DISPONIVEL, EM_ROTA ou MANUTENCAO. Placas já cadastradas são recusadas.</p>
              } @if (importTipo() === 'motoristas') {
                <p class="import-hint">categoria_cnh: A, B, C, D ou E. tipo_contrato: EFETIVO ou TEMPORARIO. E-mail e CNH já cadastrados são recusados.
                  Os motoristas importados definem a senha no primeiro acesso.</p>
              } @if (importTipo() === 'manutencoes') {
                <p class="import-hint">tipo_manutencao: PREVENTIVA ou CORRETIVA. A placa precisa estar cadastrada. Importar o histórico não muda o status do veículo.</p>
              } @if (importTipo() === 'combustivel') {
                <p class="import-hint">Informe valor_unitario ou valor_total. A placa precisa estar cadastrada. Opcional: data_abastecimento (aaaa-mm-dd ou aaaa-mm-dd hh:mm).</p>
              }

            @if (importErro()) {
              <div class="import-erro-geral"><mat-icon>error_outline</mat-icon> <span>{{ importErro() }}</span></div>
            }
            @if (importResultado(); as r) {
              <div class="modal-section import-resultado" [class.com-erros]="r.erros.length > 0">
                <div class="modal-section-title">Resultado da importação</div>
                <p class="import-resumo">
                  <strong>{{ r.importados }}</strong> de {{ r.total }} linha(s) importada(s)
                  @if (r.erros.length) { — <strong class="txt-erro">{{ r.erros.length }} com erro</strong> (não foram gravadas) }
                </p>
                @if (r.erros.length) {
                  <ul class="import-erros">
                    @for (e of r.erros; track e.linha) {
                      <li><strong>Linha {{ e.linha }}:</strong> {{ e.mensagem }}</li>
                    }
                  </ul>
                  <p class="import-hint">Corrija essas linhas no arquivo e importe de novo: as que já entraram serão recusadas como duplicadas, então envie só as corrigidas.</p>
                }
              </div>
            }
            </div>
          </div>
          <div class="modal-footer">
            @if (importResultado()) {
              <button mat-button (click)="novaImportacao()">Importar outro arquivo</button>
              <button mat-raised-button color="primary" (click)="fecharImportModal()">Fechar</button>
            } @else {
              <button mat-button (click)="fecharImportModal()">Cancelar</button>
              <button mat-raised-button color="primary" (click)="confirmarImport()"
                      [disabled]="!importFileName() || !importFileContent() || importando()">
                <mat-icon>upload</mat-icon> {{ importando() ? 'Importando…' : 'Importar' }}
              </button>
            }
          </div>
        </div>
      </div>
    }

    @if (carregando()) {
      <div class="loading"><mat-spinner diameter="48"/></div>
    } @else {

      <!-- CARDS DE ESTATÍSTICAS -->
      <div class="stats-grid">
        <div class="stat-card">
          <div class="icon" style="background:#E3F2FD">
            <mat-icon style="color:#1F3A5F">directions_car</mat-icon>
          </div>
          <div class="info">
            <div class="value">{{ stats().totalVeiculos }}</div>
            <div class="label">Total de Veículos</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="icon" style="background:#E8F5E9">
            <mat-icon style="color:#2E7D32">check_circle</mat-icon>
          </div>
          <div class="info">
            <div class="value">{{ stats().veiculosDisponiveis }}</div>
            <div class="label">Disponíveis</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="icon" style="background:#FFF3E0">
            <mat-icon style="color:#E65100">local_shipping</mat-icon>
          </div>
          <div class="info">
            <div class="value">{{ stats().veiculosEmRota }}</div>
            <div class="label">Em Rota</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="icon" style="background:#FFEBEE">
            <mat-icon style="color:#C62828">build</mat-icon>
          </div>
          <div class="info">
            <div class="value">{{ stats().veiculosManutencao }}</div>
            <div class="label">Em Manutenção</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="icon" style="background:#F3E5F5">
            <mat-icon style="color:#6A1B9A">assignment</mat-icon>
          </div>
          <div class="info">
            <div class="value">{{ stats().tarefasAtivas }}</div>
            <div class="label">Viagens Ativas</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="icon" style="background:#E8F5E9">
            <mat-icon style="color:#2E7D32">person</mat-icon>
          </div>
          <div class="info">
            <div class="value">{{ stats().motoristasDisponiveis }}</div>
            <div class="label">Motoristas Disponíveis</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="icon" style="background:#FFF3E0">
            <mat-icon style="color:#E65100">commute</mat-icon>
          </div>
          <div class="info">
            <div class="value">{{ stats().solicitacoesPendentes }}</div>
            <div class="label">Solicitações Pendentes</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="icon" style="background:#E0F2F1">
            <mat-icon style="color:#00695C">task_alt</mat-icon>
          </div>
          <div class="info">
            <div class="value">{{ stats().solicitacoesConcluidas }}</div>
            <div class="label">Solicitações Concluídas</div>
          </div>
        </div>
        <div class="stat-card">
          <div class="icon" style="background:#FFEBEE">
            <mat-icon style="color:#C62828">report_problem</mat-icon>
          </div>
          <div class="info">
            <div class="value">{{ stats().ocorrenciasRegistradas }}</div>
            <div class="label">Ocorrências Pendentes</div>
          </div>
        </div>

        <a routerLink="../documentos" class="stat-card" style="text-decoration:none">
          <div class="icon" style="background:#FFF8E1">
            <mat-icon style="color:#b45309">folder_shared</mat-icon>
          </div>
          <div class="info">
            <div class="value">{{ documentosVencendo() }}</div>
            <div class="label">Documentos a Vencer (30d)</div>
          </div>
        </a>
      </div>

      <!-- RESUMO FINANCEIRO -->
      @if (manutencoes().length > 0 || consumos().length > 0) {
        <div class="resumo-financeiro">
          <div class="resumo-card manutencao">
            <mat-icon>build</mat-icon>
            <div class="resumo-info">
              <div class="resumo-label">Total Manutenções</div>
              <div class="resumo-valor">R$ {{ totalManutencoes() | number:'1.2-2' }}</div>
            </div>
          </div>
          <div class="resumo-card combustivel">
            <mat-icon>local_gas_station</mat-icon>
            <div class="resumo-info">
              <div class="resumo-label">Total Combustível</div>
              <div class="resumo-valor">R$ {{ totalCombustivel() | number:'1.2-2' }}</div>
            </div>
          </div>
          <div class="resumo-card total">
            <mat-icon>payments</mat-icon>
            <div class="resumo-info">
              <div class="resumo-label">Custo Total da Frota</div>
              <div class="resumo-valor">R$ {{ (totalManutencoes() + totalCombustivel()) | number:'1.2-2' }}</div>
            </div>
          </div>
        </div>
      }

      <!-- VIAGENS EM ANDAMENTO -->
      <div class="section">
        <div class="section-header">
          <h2>Viagens em Andamento</h2>
          <a routerLink="../tarefas" mat-button color="primary">Ver todas</a>
        </div>
        <div class="table-container">
          <table>
            <thead>
              <tr>
                <th>Veículo</th>
                <th>Origem → Destino</th>
                <th>Motorista</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              @for (t of tarefasAtivas(); track t.id) {
                <tr>
                  <td><strong>{{ t.placaVeiculo }}</strong><br>
                      <span class="sub">{{ t.modeloVeiculo }}</span></td>
                  <td>{{ t.descricaoOrigem }}<br>
                      <span class="sub">→ {{ t.descricaoDestino }}</span></td>
                  <td>{{ t.nomeMotorista || '—' }}</td>
                  <td><span class="status-chip chip-em-andamento">Em Andamento</span></td>
                </tr>
              } @empty {
                <tr><td colspan="4" class="empty">Nenhuma viagem em andamento</td></tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      <!-- GRÁFICOS (4 CARDS COM MODELO EXECUTIVO LIMPO) -->
      <div class="charts-grid">
        
        <!-- GRÁFICO 1: Custos de Manutenção por Período (Lista Executiva) -->
        <div class="chart-card">
          <div class="chart-header-row">
            <div>
              <h3>Custos de Manutenção Evolução</h3>
              <p class="chart-subtitle">Resumo detalhado por Período</p>
            </div>
            <div class="chart-filter-row">
              <select [(ngModel)]="filtroPeriodoCustos" class="periodo-select">
                <option value="mes_atual">Mês Todo (Atual)</option>
                <option value="30d">Últimos 30 Dias</option>
                <option value="ano_atual">Este Ano</option>
                <option value="todos">Todo o Período</option>
                <option value="personalizado">Por Data (Customizado)</option>
              </select>
              @if (filtroPeriodoCustos() === 'personalizado') {
                <input type="date" [(ngModel)]="filtroDataInicioCustos" class="date-input" matTooltip="Data Inicial"/>
                <input type="date" [(ngModel)]="filtroDataFimCustos" class="date-input" matTooltip="Data Final"/>
              }
            </div>
          </div>

          @if (custosListaFiltrada().length === 0) {
            <p class="chart-empty">Sem dados de manutenção no período selecionado.</p>
          } @else {
            <div class="exec-list">
              @for (item of custosListaFiltrada(); track item.chave) {
                <div class="exec-row">
                  <div class="exec-label-group">
                    <span class="exec-date">{{ item.labelCurto }}</span>
                    <span class="exec-bar-bg">
                      <span class="exec-bar-fill" [style.width.%]="maxCustoExec() > 0 ? (item.valor / maxCustoExec() * 100) : 0"></span>
                    </span>
                  </div>
                  <div class="exec-value">R$ {{ item.valor | number:'1.2-2' }}</div>
                </div>
              }
            </div>
          }
        </div>

        <!-- GRÁFICO 2: Viagens por Tipo (Donut) -->
        <div class="chart-card">
          <h3>Viagens por Tipo</h3>
          <p class="chart-subtitle">Distribuição de CARGA / PASSAGEIRO / MISTO</p>
          @if (totalViagensDistribuicao() === 0) {
            <p class="chart-empty">Sem viagens registradas.</p>
          } @else {
            <div class="donut-wrap">
              <svg viewBox="0 0 140 140" class="donut">
                <circle cx="70" cy="70" r="60" fill="none" stroke="var(--tms-surface-subtle)" stroke-width="20"/>
                @for (seg of distribuicaoViagens(); track seg.tipo) {
                  @if (seg.valor > 0) {
                    <circle cx="70" cy="70" r="60" fill="none" [attr.stroke]="seg.cor" stroke-width="20"
                            [attr.stroke-dasharray]="(seg.pct / 100 * 376.99) + ' 376.99'"
                            [attr.stroke-dashoffset]="-(seg.inicio / 100 * 376.99)"
                            transform="rotate(-90 70 70)" />
                  }
                }
                <text x="70" y="66" text-anchor="middle" class="donut-total">{{ totalViagensDistribuicao() }}</text>
                <text x="70" y="82" text-anchor="middle" class="donut-total-label">VIAGENS</text>
              </svg>
              <div class="donut-legend">
                @for (seg of distribuicaoViagens(); track seg.tipo) {
                  <div class="legend-item">
                    <span class="legend-dot" [style.background]="seg.cor"></span>
                    <span class="legend-label">{{ seg.label }}</span>
                    <span class="legend-value">{{ seg.valor }}</span>
                    <span class="legend-pct">{{ seg.pct | number:'1.0-0' }}%</span>
                  </div>
                }
              </div>
            </div>
          }
        </div>
        
        <!-- GRÁFICO 3: Comparativo Preventiva x Corretiva (Lista Executiva Comparativa) -->
        <div class="chart-card">
          <div class="chart-header-row">
            <div>
              <h3>Comparativo Preventiva x Corretiva</h3>
              <p class="chart-subtitle">Evolução detalhada por Período</p>
            </div>
            <div class="chart-filter-row">
              <select [(ngModel)]="filtroPeriodoComparativo" class="periodo-select">
                <option value="mes_atual">Mês Todo (Atual)</option>
                <option value="30d">Últimos 30 Dias</option>
                <option value="ano_atual">Este Ano</option>
                <option value="todos">Todo o Período</option>
                <option value="personalizado">Por Data (Customizado)</option>
              </select>
              @if (filtroPeriodoComparativo() === 'personalizado') {
                <input type="date" [(ngModel)]="filtroDataInicioComp" class="date-input" matTooltip="Data Inicial"/>
                <input type="date" [(ngModel)]="filtroDataFimComp" class="date-input" matTooltip="Data Final"/>
              }
            </div>
          </div>

          @if (comparativoListaFiltrada().length === 0) {
            <p class="chart-empty">Sem dados de manutenção.</p>
          } @else {
            <div class="exec-list">
              @for (item of comparativoListaFiltrada(); track item.chave) {
                <div class="exec-row-comp">
                  <div class="exec-date-title">{{ item.labelCurto }}</div>
                  <div class="exec-comp-bars">
                    <div class="comp-subrow">
                      <span class="tag-prev">Preventiva</span>
                      <span class="exec-bar-bg"><span class="exec-bar-fill prev" [style.width.%]="maxCompExec() > 0 ? (item.prev / maxCompExec() * 100) : 0"></span></span>
                      <span class="val">R$ {{ item.prev | number:'1.2-2' }}</span>
                    </div>
                    <div class="comp-subrow">
                      <span class="tag-corr">Corretiva</span>
                      <span class="exec-bar-bg"><span class="exec-bar-fill corr" [style.width.%]="maxCompExec() > 0 ? (item.corr / maxCompExec() * 100) : 0"></span></span>
                      <span class="val">R$ {{ item.corr | number:'1.2-2' }}</span>
                    </div>
                  </div>
                </div>
              }
            </div>
          }
        </div>

        <!-- GRÁFICO 4: Top 5 Gastos com Combustível -->
        <div class="chart-card">
          <h3>Top 5 Gastos com Combustível</h3>
          <p class="chart-subtitle">Veículos com maior consumo global (R$)</p>
          @if (rankingCombustivel().length === 0) {
            <p class="chart-empty">Sem dados de abastecimento.</p>
          } @else {
            <div class="v-bar-chart">
              @for (item of rankingCombustivel(); track item.placa) {
                <div class="v-bar-col">
                  <span class="v-bar-val">R$ {{ item.valor | number:'1.2-2' }}</span>
                  <div class="v-bar-track">
                    <div class="v-bar-fill comb-fill" [style.height.%]="item.percent" matTooltip="{{ item.placa }}"></div>
                  </div>
                  <span class="v-bar-label">{{ item.placa }}</span>
                </div>
              }
            </div>
          }
        </div>
      </div>
      
      <!-- RELATÓRIO DE KM -->
      @if (tarefasConcluidas().length > 0) {
        <h3 class="section-title">Relatório de KM</h3>
        <div class="km-relatorio">
          <table>
            <thead>
              <tr>
                <th>Rota</th>
                <th class="num">Esperada</th>
                <th class="num">Real</th>
                <th class="num">Variação</th>
              </tr>
            </thead>
            <tbody>
              @for (t of tarefasConcluidas(); track t.id) {
                <tr>
                  <td class="rota-cell">{{ t.descricaoOrigem }} → {{ t.descricaoDestino }}</td>
                  <td class="num">{{ t.kmEsperada ? (t.kmEsperada | number:'1.0-2') : '—' }}</td>
                  <td class="num"><strong>{{ t.kmRodada ? (t.kmRodada | number:'1.0-2') : '—' }}</strong></td>
                  <td class="num" [class.var-pos]="calcVar(t) <= 0" [class.var-neg]="calcVar(t) > 0">
                    {{ t.kmEsperada && t.kmRodada ? (calcVar(t) | number:'1.0-2') : '—' }}
                  </td>
                </tr>
              }
            </tbody>
            <tfoot>
              <tr>
                <td><strong>Total</strong></td>
                <td class="num"><strong>{{ totalEsperado() | number:'1.0-2' }}</strong></td>
                <td class="num"><strong>{{ totalReal() | number:'1.0-2' }}</strong></td>
                <td class="num" [class.var-pos]="totalVar() <= 0" [class.var-neg]="totalVar() > 0">
                  <strong>{{ totalVar() | number:'1.0-2' }}</strong>
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      }

      <!-- RELATÓRIO DE GASTOS DE MANUTENÇÃO -->
      @if (manutencoes().length > 0) {
        <h3 class="section-title">Relatório de Manutenções</h3>
        <div class="km-relatorio">
          <table>
            <thead>
              <tr>
                <th>Veículo</th>
                <th>Data</th>
                <th>Tipo</th>
                <th>Descrição</th>
                <th class="num">Valor</th>
              </tr>
            </thead>
            <tbody>
              @for (m of manutencoes().slice(0, 10); track m.id) {
                <tr>
                  <td><strong>{{ m.placaVeiculo }}</strong></td>
                  <td>{{ m.dataManutencao | date:'dd/MM/yyyy' }}</td>
                  <td>{{ m.tipoManutencao === 'PREVENTIVA' ? 'Preventiva' : 'Corretiva' }}</td>
                  <td>{{ m.descricao }}</td>
                  <td class="num">R$ {{ m.valorTotal | number:'1.2-2' }}</td>
                </tr>
              }
            </tbody>
            <tfoot>
              <tr>
                <td colspan="4"><strong>Total Manutenções ({{ manutencoes().length }} registros)</strong></td>
                <td class="num"><strong>R$ {{ totalManutencoes() | number:'1.2-2' }}</strong></td>
              </tr>
            </tfoot>
          </table>
        </div>
      }

      <!-- RELATÓRIO DE GASTOS DE COMBUSTÍVEL -->
      @if (consumos().length > 0) {
        <h3 class="section-title">Relatório de Combustível</h3>
        <div class="km-relatorio">
          <table>
            <thead>
              <tr>
                <th>Veículo</th>
                <th>Data</th>
                <th>Combustível</th>
                <th class="num">Litros/kWh</th>
                <th class="num">Valor Total</th>
              </tr>
            </thead>
            <tbody>
              @for (c of consumos().slice(0, 10); track c.id) {
                <tr>
                  <td><strong>{{ c.placaVeiculo }}</strong></td>
                  <td>{{ c.dataAbastecimento | date:'dd/MM/yyyy' }}</td>
                  <td>{{ c.tipoCombustivel }}</td>
                  <td class="num">{{ c.litrosKwh | number:'1.2-2' }}</td>
                  <td class="num">R$ {{ c.valorTotal | number:'1.2-2' }}</td>
                </tr>
              }
            </tbody>
            <tfoot>
              <tr>
                <td colspan="4"><strong>Total Combustível ({{ consumos().length }} registros)</strong></td>
                <td class="num"><strong>R$ {{ totalCombustivel() | number:'1.2-2' }}</strong></td>
              </tr>
            </tfoot>
          </table>
        </div>
      }

    }

  `,
  styles: [`
    .page-header {
      margin-bottom: 24px;
      display: flex; justify-content: space-between; align-items: flex-start;
      h1 { font-size: 24px; font-weight: 700; color: #1A1A2E; }
      p { color: #5C6370; margin-top: 4px; }
    }
    .refresh-zone {
      display: flex; align-items: center; gap: 10px;
      .last-update {
        display: flex; align-items: center; gap: 4px;
        font-size: 12px; color: #5C6370;
        mat-icon { font-size: 14px; width: 14px; height: 14px; color: #5C6370; }
      }
      button mat-icon { color: #37474F; }
      button:hover mat-icon { color: #1A1A2E; }
      .live-dot {
        width: 8px; height: 8px; border-radius: 50%;
        background: #4CAF50; animation: pulse 2s infinite;
      }
    }
    @keyframes pulse {
      0% { opacity: 1; transform: scale(1); }
      50% { opacity: .5; transform: scale(1.3); }
      100% { opacity: 1; transform: scale(1); }
    }

    .loading { display: grid; place-items: center; height: 200px; }
    .stats-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px,1fr));
                  gap: 16px; margin-bottom: 32px; }
    .section { margin-bottom: 32px; }
    .section-header { display: flex; align-items: center; justify-content: space-between;
                      margin-bottom: 12px;
      h2 { font-size: 18px; font-weight: 700; color: #1A1A2E; } }

    /* Tabela */
    .table-container {
      background: var(--tms-surface); 
      border: 1px solid var(--tms-border); 
      border-radius: 12px;
      box-shadow: var(--tms-shadow-sm); 
      overflow: hidden;
    }
    table { width: 100%; border-collapse: collapse;
      th { background: var(--tms-surface-alt); padding: 12px 16px; text-align: left;
           font-size: 12px; font-weight: 600; color: var(--tms-text-header-cell); text-transform: uppercase; }
      td { padding: 14px 16px; border-top: 1px solid var(--tms-border);
           font-size: 14px; color: var(--tms-text-body);
           .sub { color: var(--tms-text-secondary); font-size: 12px; } }
    }

    .chip-em-andamento { background: rgba(21,101,192,.15); color: #2C7BF2; padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 700;}
    .empty { text-align: center; color: var(--tms-text-muted); padding: 32px !important; }

    .section-title { font-size: 14px; font-weight: 700; color: var(--tms-text-strong);
                     text-transform: uppercase; letter-spacing: .8px; margin: 24px 0 8px; }
    .km-relatorio { 
      background: var(--tms-surface); 
      border: 1px solid var(--tms-border); 
      border-radius: 12px;
      box-shadow: var(--tms-shadow-sm); 
      overflow-x: auto; 
      margin-bottom: 24px; 
    }
    .km-relatorio table { width: 100%; border-collapse: collapse; font-size: 12px;
      th { background: var(--tms-surface-alt); padding: 8px 10px; text-align: left; font-weight: 700; color: var(--tms-text-header-cell); text-transform: uppercase; font-size: 10px; }
      th.num, td.num { text-align: right; font-variant-numeric: tabular-nums; }
      td { padding: 8px 10px; border-top: 1px solid var(--tms-border); color: var(--tms-text-body); }
    .rota-cell { max-width: 250px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      tfoot td { border-top: 2px solid var(--tms-border); background: var(--tms-surface-alt); font-size: 13px; }
    .var-pos { color: var(--tms-success); font-weight: 700; }
    .var-neg { color: var(--tms-danger); font-weight: 700; }
    }

    .resumo-financeiro {
      display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
      gap: 16px; margin-bottom: 24px;
    }

    .btn-importar {
      background: #00695C !important;
      color: #ffffff !important;
      font-weight: 600;
      margin-right: 8px;
    }

    .btn-importar mat-icon,
    .btn-exportar mat-icon {
      color: inherit !important;
    }

    .btn-exportar {
      background: #1F3A5F !important;
      color: #ffffff !important;
      font-weight: 600;
    }

    .header-actions .refresh-zone .last-update,
    .header-actions .refresh-zone .last-update mat-icon,
    .header-actions .refresh-zone button mat-icon {
      color: var(--tms-text-strong) !important;
    }

    /* MODAL */
    .modal-backdrop {
      position: fixed; inset: 0; z-index: 1000; padding: 16px;
      background: var(--tms-modal-backdrop); backdrop-filter: blur(2px);
      display: flex; align-items: center; justify-content: center;
      animation: modalFadeIn .15s ease-out;
    }
    .modal-card {
      background: var(--tms-surface); color: var(--tms-text-body);
      border: 1px solid var(--tms-border); border-radius: 12px;
      width: 100%; max-width: 620px; max-height: 90vh; overflow-y: auto;
      box-shadow: var(--tms-shadow-lg); animation: modalSlideUp .2s ease-out;
    }
    .modal-header {
      display: flex; justify-content: space-between; align-items: center;
      padding: 16px 20px; border-bottom: 1px solid var(--tms-border);
      position: sticky; top: 0; background: var(--tms-surface); z-index: 1;
      h3 { font-size: 16px; font-weight: 700; color: var(--tms-text-strong); margin: 0; }
      button mat-icon { color: var(--tms-text-muted); }
    }
    .modal-body { padding: 20px; }
    .modal-footer {
      display: flex; justify-content: flex-end; gap: 8px;
      padding: 12px 20px; border-top: 1px solid var(--tms-border);
      position: sticky; bottom: 0; background: var(--tms-surface);
      button[mat-button] { color: var(--tms-text-strong) !important; }
      button.mat-primary:not([disabled]) {
        background-color: var(--tms-primary-blue) !important;
        color: #ffffff !important;
      }
    }

    @keyframes modalFadeIn { from { opacity: 0; } to { opacity: 1; } }
    @keyframes modalSlideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
    .modal-section { margin-bottom: 20px; }
    .modal-section-title { font-size: 13px; font-weight: 700; color: var(--tms-primary-blue); margin-bottom: 10px; text-transform: uppercase; letter-spacing: .5px; }
    .checks-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px 16px; }
    ::ng-deep .checks-grid .mdc-label { color: var(--tms-text-body) !important; }
    ::ng-deep .check-all .mdc-label { font-weight: 700 !important; color: var(--tms-text-strong) !important; }
    .checks-divider { grid-column: 1/-1; height: 1px; background: var(--tms-border); margin: 4px 0; }
    
    .fmt-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 8px; }
    .fmt-btn { 
      display: flex; align-items: center; justify-content: center; gap: 6px; padding: 10px 8px;
      color: var(--tms-text-strong) !important;
      border: 1px solid var(--tms-border-dashed) !important;
      background: transparent !important;
      &.active { 
        background: var(--tms-primary-blue) !important; 
        color: #ffffff !important; 
        border-color: var(--tms-primary-blue) !important; 
      }
      mat-icon { font-size: 18px; width: 18px; height: 18px; } 
    }
    
    .file-zone { display: flex; align-items: center; gap: 12px; padding: 16px; background: var(--tms-surface-subtle); border-radius: 8px; border: 2px dashed var(--tms-border-dashed); flex-wrap: wrap; }
    .file-ok { display: flex; align-items: center; gap: 4px; font-size: 13px; color: var(--tms-success); font-weight: 600;
      mat-icon { font-size: 18px; width: 18px; height: 18px; } }
    .format-info { background: var(--tms-surface-alt); border: 1px solid var(--tms-border); border-radius: 8px; padding: 10px 12px; margin-bottom: 8px;
      code { font-size: 11px; color: var(--tms-primary-blue); word-break: break-all; } }
    .import-hint { font-size: 11px; color: var(--tms-text-muted); margin-top: 6px; line-height: 1.4; }
    .import-erro-geral { display: flex; gap: 8px; align-items: flex-start; margin: 12px 0 0; padding: 10px 12px; border-radius: 8px;
      background: #fdecec; color: #b91c1c; font-size: 13px; line-height: 1.4; }
    .import-erro-geral mat-icon { flex-shrink: 0; font-size: 20px; width: 20px; height: 20px; }
    .import-resultado { margin-top: 12px; padding: 12px; border-radius: 8px; background: #e9f8ef; border: 1px solid #b7e4c7; }
    .import-resultado.com-erros { background: #fff6e0; border-color: #f2d58a; }
    .import-resumo { margin: 4px 0 8px; font-size: 14px; }
    .txt-erro { color: #b91c1c; }
    .import-erros { margin: 0 0 8px; padding-left: 18px; max-height: 190px; overflow: auto; font-size: 12.5px; line-height: 1.45; }

    .resumo-card {
      background: var(--tms-surface); 
      border-radius: 12px; 
      padding: 20px;
      display: flex; 
      align-items: center; 
      gap: 16px;
      box-shadow: var(--tms-shadow-sm); 
      border-left: 4px solid var(--tms-border);
      mat-icon { font-size: 32px; width: 32px; height: 32px; }
      .resumo-info { 
        .resumo-label { 
          font-size: 12px; 
          color: var(--tms-text-secondary); 
          font-weight: 600; 
          text-transform: uppercase; 
        }
        .resumo-valor { 
          font-size: 22px; 
          font-weight: 800; 
          color: var(--tms-text-strong); 
          margin-top: 4px; 
        } 
      }
      &.manutencao { border-left-color: var(--tms-warning); mat-icon { color: var(--tms-warning); } }
      &.combustivel { border-left-color: var(--tms-primary-blue); mat-icon { color: var(--tms-primary-blue); } }
      &.total { border-left-color: var(--tms-success); mat-icon { color: var(--tms-success); } }
    }
    
    /* Grid de Gráficos */
    .charts-grid {
      display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; margin-bottom: 32px;
    }
    @media (max-width: 900px) { .charts-grid { grid-template-columns: 1fr; } }

    .chart-card {
      background: var(--tms-surface); 
      border: 1px solid var(--tms-border); 
      border-radius: 8px;
      padding: 20px 24px; 
      box-shadow: var(--tms-shadow-sm);
      h3 { font-size: 14px; font-weight: 700; color: var(--tms-text-strong);
           text-transform: uppercase; letter-spacing: .06em; margin: 0 0 4px; }
      .chart-subtitle { font-size: 12px; color: var(--tms-text-secondary); margin: 0 0 16px; }
    }
    .chart-empty { color: var(--tms-text-muted); font-size: 13px; text-align: center; padding: 40px 0; }
    
    .chart-header-row {
      display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; gap: 8px; flex-wrap: wrap;
      .chart-subtitle { margin-bottom: 0; }
    }
    .chart-filter-row {
      display: flex; gap: 6px; align-items: center; flex-wrap: wrap;
    }
    .periodo-select, .date-input {
      background: var(--tms-surface-alt); color: var(--tms-text-strong); border: 1px solid var(--tms-border);
      border-radius: 6px; padding: 6px 10px; font-size: 12px; font-family: inherit; cursor: pointer;
      &:focus { outline: none; border-color: var(--tms-primary-blue); }
    }

    /* ESTILO EXECUTIVO DE LISTAS DE BARRAS PROPORCIONAIS */
    .exec-list {
      display: flex; flex-direction: column; gap: 12px; max-height: 220px; overflow-y: auto; padding-right: 4px;
    }
    .exec-row {
      display: flex; align-items: center; justify-content: space-between; gap: 12px; font-size: 12px;
    }
    .exec-label-group {
      display: flex; align-items: center; gap: 10px; flex: 1;
    }
    .exec-date {
      min-width: 50px; font-weight: 600; color: var(--tms-text-secondary);
    }
    .exec-bar-bg {
      flex: 1; height: 10px; background: var(--tms-surface-alt); border-radius: 5px; overflow: hidden; border: 1px solid var(--tms-border);
    }
    .exec-bar-fill {
      display: block; height: 100%; background: var(--tms-primary-blue); border-radius: 5px; transition: width 0.5s ease;
      &.prev { background: var(--tms-info); }
      &.corr { background: var(--tms-danger); }
    }
    .exec-value {
      font-weight: 700; color: var(--tms-text-strong); min-width: 90px; text-align: right;
    }

    .exec-row-comp {
      display: flex; flex-direction: column; gap: 6px; padding: 8px 0; border-bottom: 1px solid var(--tms-border);
      &:last-child { border-bottom: none; }
    }
    .exec-date-title {
      font-weight: 700; font-size: 13px; color: var(--tms-text-strong);
    }
    .exec-comp-bars {
      display: flex; flex-direction: column; gap: 4px;
    }
    .comp-subrow {
      display: flex; align-items: center; gap: 10px; font-size: 11px;
      .tag-prev { min-width: 65px; color: var(--tms-info); font-weight: 600; }
      .tag-corr { min-width: 65px; color: var(--tms-danger); font-weight: 600; }
      .val { min-width: 80px; text-align: right; font-weight: 700; color: var(--tms-text-strong); }
    }

    .donut-wrap { display: flex; align-items: center; gap: 24px; }
    .donut { width: 150px; height: 150px; flex-shrink: 0; }
    .donut-total { font-size: 22px; font-weight: 800; fill: var(--tms-text-strong); }
    .donut-total-label { font-size: 10px; fill: var(--tms-text-secondary); }
    .donut-legend { flex: 1; display: flex; flex-direction: column; gap: 10px; }
    .legend-item { display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--tms-text-body); }
    .legend-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
    .legend-label { flex: 1; }
    .legend-value { font-weight: 700; color: var(--tms-text-strong); }
    .legend-pct { color: var(--tms-text-secondary); font-size: 12px; width: 42px; text-align: right; }

    /* Gráficos Verticais (Combustível) */
    .v-bar-chart {
      display: flex; align-items: flex-end; justify-content: space-around; gap: 16px;
      height: 190px; padding-top: 24px; border-bottom: 2px solid var(--tms-border);
      margin-bottom: 8px; padding-bottom: 8px; overflow-x: auto;
    }
    .v-bar-col {
      display: flex; flex-direction: column; align-items: center; justify-content: flex-end;
      flex: 1; min-width: 60px; height: 100%; gap: 6px;
    }
    .v-bar-track {
      width: 40px; background: var(--tms-surface-alt); border-radius: 6px 6px 0 0;
      display: flex; align-items: flex-end; height: 100%; border: 1px solid var(--tms-border); border-bottom: none;
    }
    .v-bar-fill { width: 100%; border-radius: 6px 6px 0 0; transition: height 0.6s ease; }
    .v-bar-fill.comb-fill { background: var(--tms-primary-blue); }

    .v-bar-label { font-size: 12px; font-weight: 600; color: var(--tms-text-secondary); text-align: center; }
    .v-bar-val { font-size: 11px; font-weight: 700; color: var(--tms-text-strong); text-align: center; }

    @media (max-width: 768px) {
      .page-header { flex-direction: column; gap: 8px; }
      .header-actions { flex-wrap: wrap; }
      .stats-grid { grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 10px; }
      .resumo-financeiro { grid-template-columns: 1fr; }
      .km-relatorio table { font-size: 11px; }
      .checks-grid { grid-template-columns: 1fr; }
      .fmt-grid { grid-template-columns: 1fr 1fr; }
      .modal-card { max-width: 100%; max-height: 90vh; }
    }
  `]
})

export class DashboardComponent implements OnInit, OnDestroy {
  tarefasConcluidas = signal<Tarefa[]>([]);
  manutencoes = signal<Manutencao[]>([]);
  consumos = signal<GastoConsumo[]>([]);
  kmFinalOdometro: number | null = null;
  carregando = signal(true);
  ultimaAtualizacao = signal<Date>(new Date());
  stats = signal({ totalVeiculos: 0, veiculosDisponiveis: 0, veiculosEmRota: 0,
                    veiculosManutencao: 0, tarefasAtivas: 0, motoristasDisponiveis: 0,
                    solicitacoesPendentes: 0, solicitacoesConcluidas: 0, ocorrenciasRegistradas: 0 });
  tarefasAtivas = signal<Tarefa[]>([]);
  todasTarefas = signal<Tarefa[]>([]);
  documentosVencendo = signal(0);

  // ── Filtros de Período padrão 'mes_atual' (Mês todo por padrão) ──
  filtroPeriodoCustos = signal<string>('mes_atual');
  filtroDataInicioCustos = signal<string>('');
  filtroDataFimCustos = signal<string>('');

  filtroPeriodoComparativo = signal<string>('mes_atual');
  filtroDataInicioComp = signal<string>('');
  filtroDataFimComp = signal<string>('');

  private filtrarPorPeriodo(dataIso: string, filtro: string, ini: string, fim: string): boolean {
    if (!dataIso) return false;
    const dataStr = dataIso.split('T')[0];
    const d = new Date(dataIso);
    const hoje = new Date();
    const anoAtual = hoje.getFullYear();
    const mesAtual = hoje.getMonth();

    if (filtro === 'mes_atual') {
      const primeiroDia = `${anoAtual}-${String(mesAtual + 1).padStart(2, '0')}-01`;
      const ultimoDiaObj = new Date(anoAtual, mesAtual + 1, 0);
      const ultimoDia = `${anoAtual}-${String(mesAtual + 1).padStart(2, '0')}-${String(ultimoDiaObj.getDate()).padStart(2, '0')}`;
      return dataStr >= primeiroDia && dataStr <= ultimoDia;
    } else if (filtro === 'personalizado') {
      if (ini && dataStr < ini) return false;
      if (fim && dataStr > fim) return false;
      return true;
    } else if (filtro === '30d') {
      const limite = new Date();
      limite.setDate(limite.getDate() - 30);
      return d >= limite;
    } else if (filtro === 'ano_atual') {
      return d.getFullYear() === anoAtual;
    }
    return true;
  }

  // ── Gráfico 1: Custos de Manutenção em Lista Executiva ──
  custosListaFiltrada = computed(() => {
    const filtro = this.filtroPeriodoCustos();
    const ini = this.filtroDataInicioCustos();
    const fim = this.filtroDataFimCustos();
    const mapa = new Map<string, number>();

    const hoje = new Date();
    const anoAtual = hoje.getFullYear();
    const mesAtual = hoje.getMonth();

    if (filtro === 'mes_atual') {
      const ultimoDia = new Date(anoAtual, mesAtual + 1, 0).getDate();
      for (let dia = 1; dia <= ultimoDia; dia++) {
        const dStr = String(dia).padStart(2, '0');
        const mStr = String(mesAtual + 1).padStart(2, '0');
        mapa.set(`${anoAtual}-${mStr}-${dStr}`, 0);
      }
    }

    for (const m of this.manutencoes()) {
      if (!m.dataManutencao) continue;
      if (!this.filtrarPorPeriodo(m.dataManutencao, filtro, ini, fim)) continue;

      const dataStr = m.dataManutencao.split('T')[0];
      let chave = dataStr;
      if (filtro === 'ano_atual' || filtro === 'todos') {
        const d = new Date(m.dataManutencao);
        chave = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      }
      mapa.set(chave, (mapa.get(chave) ?? 0) + Number(m.valorTotal || 0));
    }

    const mesesNomes = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];
    return Array.from(mapa.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([chave, valor]) => {
        let labelCurto = chave;
        if (chave.length === 10) {
          const [, mes, dia] = chave.split('-');
          labelCurto = `${dia}/${mes}`;
        } else if (chave.length === 7) {
          const [ano, mes] = chave.split('-');
          labelCurto = `${mesesNomes[Number(mes) - 1]}/${ano.slice(2)}`;
        }
        return { chave, labelCurto, valor };
      });
  });

  maxCustoExec = computed(() => {
    const vals = this.custosListaFiltrada().map(i => i.valor);
    return vals.length ? Math.max(...vals, 1) : 1;
  });


  // ── Gráfico 3: Comparativo Preventiva x Corretiva (Lista Executiva) ──
  comparativoListaFiltrada = computed(() => {
    const filtro = this.filtroPeriodoComparativo();
    const ini = this.filtroDataInicioComp();
    const fim = this.filtroDataFimComp();

    const mapaPrev = new Map<string, number>();
    const mapaCorr = new Map<string, number>();
    const chavesSet = new Set<string>();

    const hoje = new Date();
    const anoAtual = hoje.getFullYear();
    const mesAtual = hoje.getMonth();

    if (filtro === 'mes_atual') {
      const ultimoDia = new Date(anoAtual, mesAtual + 1, 0).getDate();
      for (let dia = 1; dia <= ultimoDia; dia++) {
        const dStr = String(dia).padStart(2, '0');
        const mStr = String(mesAtual + 1).padStart(2, '0');
        const chave = `${anoAtual}-${mStr}-${dStr}`;
        chavesSet.add(chave);
        mapaPrev.set(chave, 0);
        mapaCorr.set(chave, 0);
      }
    }

    for (const m of this.manutencoes()) {
      if (!m.dataManutencao) continue;
      if (!this.filtrarPorPeriodo(m.dataManutencao, filtro, ini, fim)) continue;

      const dataStr = m.dataManutencao.split('T')[0];
      let chave = dataStr;
      if (filtro === 'ano_atual' || filtro === 'todos') {
        const d = new Date(m.dataManutencao);
        chave = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      }
      chavesSet.add(chave);

      const val = Number(m.valorTotal || 0);
      if (m.tipoManutencao === 'PREVENTIVA') {
        mapaPrev.set(chave, (mapaPrev.get(chave) ?? 0) + val);
      } else {
        mapaCorr.set(chave, (mapaCorr.get(chave) ?? 0) + val);
      }
    }

    const labelsKeys = Array.from(chavesSet).sort((a, b) => a.localeCompare(b));
    const mesesNomes = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];

    return labelsKeys.map(k => {
      let labelCurto = k;
      if (k.length === 10) {
        const [, mes, dia] = k.split('-');
        labelCurto = `${dia}/${mes}`;
      } else if (k.length === 7) {
        const [ano, mes] = k.split('-');
        labelCurto = `${mesesNomes[Number(mes) - 1]}/${ano.slice(2)}`;
      }
      const prev = mapaPrev.get(k) ?? 0;
      const corr = mapaCorr.get(k) ?? 0;
      return { chave: k, labelCurto, prev, corr };
    });
  });

  maxCompExec = computed(() => {
    let max = 1;
    for (const item of this.comparativoListaFiltrada()) {
      if (item.prev > max) max = item.prev;
      if (item.corr > max) max = item.corr;
    }
    return max;
  });


  // ── Gráfico: distribuição de viagens por tipo ──
  private readonly CORES_TIPO_USO: Record<string, string> = {
    CARGA: 'var(--tms-primary-blue)', 
    PASSAGEIRO: 'var(--tms-purple)', 
    MISTO: 'var(--tms-accent)'
  };
  private readonly LABELS_TIPO_USO: Record<string, string> = {
    CARGA: 'Carga', PASSAGEIRO: 'Passageiro', MISTO: 'Misto'
  };

  distribuicaoViagens = computed(() => {
    const totais: Record<string, number> = { CARGA: 0, PASSAGEIRO: 0, MISTO: 0 };
    for (const t of this.todasTarefas()) {
      if (t.tipoUso && totais[t.tipoUso] !== undefined) totais[t.tipoUso]++;
    }
    const total = totais['CARGA'] + totais['PASSAGEIRO'] + totais['MISTO'];
    let acumulado = 0;
    return (['CARGA', 'PASSAGEIRO', 'MISTO'] as const).map(tipo => {
      const valor = totais[tipo];
      const pct = total > 0 ? (valor / total) * 100 : 0;
      const inicio = acumulado;
      acumulado += pct;
      return { tipo, label: this.LABELS_TIPO_USO[tipo], valor, pct, cor: this.CORES_TIPO_USO[tipo], inicio };
    });
  });

  totalViagensDistribuicao = computed(() =>
    this.distribuicaoViagens().reduce((acc, d) => acc + d.valor, 0)
  );

  rankingCombustivel = computed(() => {
    const lista = this.consumos();
    const mapa = new Map<string, number>();
    
    lista.forEach(c => {
      const placa = c.placaVeiculo || 'Desconhecido';
      const val = Number(c.valorTotal) || 0;
      mapa.set(placa, (mapa.get(placa) || 0) + val);
    });

    const array = Array.from(mapa.entries()).map(([placa, valor]) => ({ placa, valor }));
    array.sort((a, b) => b.valor - a.valor);
    const top5 = array.slice(0, 5);
    const maxGasto = top5.length > 0 ? top5[0].valor : 0;

    return top5.map(item => ({ ...item, percent: maxGasto ? (item.valor / maxGasto) * 100 : 0 }));
  });


  private readonly INTERVALO_MS = 30_000;
  private refreshTimer?: Subscription;

  ngOnInit(): void {
    this.carregar();
    this.refreshTimer = timer(this.INTERVALO_MS, this.INTERVALO_MS).subscribe(() => this.carregar());
  }

  ngOnDestroy(): void {
    this.refreshTimer?.unsubscribe();
  }

  recarregar(): void { this.carregar(); }

  carregar(): void {
    this.documentoVeiculoSvc.listarVencendo(30)
      .pipe(catchError(() => of([])))
      .subscribe(lista => this.documentosVencendo.set(lista.length));
    
    this.veiculoSvc.listar()
      .pipe(catchError(err => { console.error('Falha ao carregar veículos:', err); return of([] as Veiculo[]); }))
      .subscribe(veiculos => {
        this.stats.update(s => ({
          ...s,
          totalVeiculos:       veiculos.length,
          veiculosDisponiveis: veiculos.filter(v => v.status === 'DISPONIVEL').length,
          veiculosEmRota:      veiculos.filter(v => v.status === 'EM_ROTA').length,
          veiculosManutencao:  veiculos.filter(v => v.status === 'MANUTENCAO').length,
        }));
        this.ultimaAtualizacao.set(new Date());
        this.carregando.set(false);
      });
      
    this.tarefaSvc.listar('EM_ANDAMENTO')
      .pipe(catchError(err => { console.error('Falha ao carregar tarefas:', err); return of([] as Tarefa[]); }))
      .subscribe(tarefas => {
        this.stats.update(s => ({ ...s, tarefasAtivas: tarefas.length }));
        this.tarefasAtivas.set(tarefas.slice(0, 5));
        this.ultimaAtualizacao.set(new Date());
      });

    this.tarefaSvc.listar('CONCLUIDA')
      .pipe(catchError(err => { console.error('Falha ao carregar tarefas concluídas:', err); return of([] as Tarefa[]); }))
      .subscribe(tarefas => {
        this.tarefasConcluidas.set(tarefas.slice(0, 20));
        this.ultimaAtualizacao.set(new Date());
      });

    this.tarefaSvc.listar()
      .pipe(catchError(err => { console.error('Falha ao carregar todas as tarefas:', err); return of([] as Tarefa[]); }))
      .subscribe(tarefas => {
        this.todasTarefas.set(tarefas);
        this.ultimaAtualizacao.set(new Date());
      });

    this.motoristaSvc.listarDisponiveis()
      .pipe(catchError(err => { console.error('Falha ao carregar motoristas:', err); return of([]); }))
      .subscribe(motoristas => {
        this.stats.update(s => ({ ...s, motoristasDisponiveis: motoristas.length }));
        this.ultimaAtualizacao.set(new Date());
      });

    this.solicitacaoSvc.contarPendentes()
      .pipe(catchError(err => { console.error('Falha ao carregar solicitações pendentes:', err); return of(0); }))
      .subscribe(count => {
        this.stats.update(s => ({ ...s, solicitacoesPendentes: count }));
        this.ultimaAtualizacao.set(new Date());
      });

    this.solicitacaoSvc.contarConcluidas()
      .pipe(catchError(err => { console.error('Falha ao carregar solicitações concluídas:', err); return of(0); }))
      .subscribe(count => {
        this.stats.update(s => ({ ...s, solicitacoesConcluidas: count }));
        this.ultimaAtualizacao.set(new Date());
      });

    this.ocorrenciaSvc.contarRegistradas()
      .pipe(catchError(err => { console.error('Falha ao carregar ocorrências:', err); return of(0); }))
      .subscribe(count => {
        this.stats.update(s => ({ ...s, ocorrenciasRegistradas: count }));
        this.ultimaAtualizacao.set(new Date());
      });

    this.manutencaoSvc.listar()
      .pipe(catchError(err => { console.error('Falha ao carregar manutenções:', err); return of([]); }))
      .subscribe(lista => {
        this.manutencoes.set(lista);
        this.ultimaAtualizacao.set(new Date());
      });

    this.consumoSvc.listar()
      .pipe(catchError(err => { console.error('Falha ao carregar consumos:', err); return of([]); }))
      .subscribe(lista => {
        this.consumos.set(lista);
        this.ultimaAtualizacao.set(new Date());
      });
  }

  calcVar(t: Tarefa): number {
    if (!t.kmEsperada || !t.kmRodada) return 0;
    return Number(t.kmRodada) - Number(t.kmEsperada);
  }
  totalEsperado(): number {
    return this.tarefasConcluidas().reduce((s, t) => s + (Number(t.kmEsperada) || 0), 0);
  }
  totalReal(): number {
    return this.tarefasConcluidas().reduce((s, t) => s + (Number(t.kmRodada) || 0), 0);
  }
  totalVar(): number {
    return this.totalReal() - this.totalEsperado();
  }

  totalManutencoes(): number {
    return this.manutencoes().reduce((s, m) => s + (Number(m.valorTotal) || 0), 0);
  }

  totalCombustivel(): number {
    return this.consumos().reduce((s, c) => s + (Number(c.valorTotal) || 0), 0);
  }

  exportModalAberto = signal(false);

  importModalAberto = signal(false);
  importTipo = signal<'veiculos' | 'motoristas' | 'manutencoes' | 'combustivel'>('veiculos');
  importFormato = signal<'csv' | 'xlsx'>('csv');
  importFileName = signal<string | null>(null);
  importFileContent = signal<string | null>(null);
  importando = signal(false);
  importResultado = signal<ResultadoImportacao | null>(null);
  importErro = signal<string | null>(null);
  exportFormato = signal<'csv' | 'xlsx' | 'pdf'>('csv');
  exportSel = { todos: true, km: true, manutencoes: true, combustivel: true, tarefas: true };

  constructor(
    private veiculoSvc: VeiculoService,
    private tarefaSvc: TarefaService,
    private motoristaSvc: MotoristaService,
    private solicitacaoSvc: SolicitacaoService,
    private ocorrenciaSvc: OcorrenciaService,
    private manutencaoSvc: ManutencaoService,
    private consumoSvc: ConsumoService,
    private snack: MatSnackBar,
    private documentoVeiculoSvc: DocumentoVeiculoService,
    private importacaoSvc: ImportacaoService,
  ) {}

  abrirExportModal(): void { this.exportModalAberto.set(true); }
  fecharExportModal(): void { this.exportModalAberto.set(false); }

  abrirImportModal(): void {
    this.importModalAberto.set(true);
    this.importFileName.set(null);
    this.importFileContent.set(null);
    this.importResultado.set(null);
    this.importErro.set(null);
    this.importTipo.set('veiculos');
    this.importFormato.set('csv');
  }
  fecharImportModal(): void { this.importModalAberto.set(false); }

  onFileSelected(event: any): void {
    const file = event.target.files[0];
    if (!file) return;
    this.importFileName.set(file.name);
    this.importErro.set(null);
    this.importResultado.set(null);
    const reader = new FileReader();
    reader.onload = (e) => { this.importFileContent.set(decodificarTexto(e.target?.result as ArrayBuffer)); };
    reader.readAsArrayBuffer(file);
  }

  /** Envia as linhas da planilha ao servidor, que valida e grava cada uma (mesmas regras do cadastro manual). */
  confirmarImport(): void {
    const conteudo = this.importFileContent();
    if (!conteudo || this.importando()) return;
    const planilha = lerCsv(conteudo);
    if (!planilha.linhas.length) {
      this.importErro.set('Arquivo vazio ou sem linhas de dados (a primeira linha deve ser o cabeçalho).');
      return;
    }
    this.importErro.set(null);
    this.importando.set(true);
    this.importacaoSvc.importar(this.importTipo(), planilha.linhas).subscribe({
      next: (r) => {
        this.importando.set(false);
        this.importResultado.set(r);
        if (r.importados > 0) this.carregar();   // atualiza os cartões e relatórios com o que entrou
      },
      error: (err) => {
        this.importando.set(false);
        const corpo = err?.error;
        const detalhes = Array.isArray(corpo?.erros) && corpo.erros.length ? ' ' + corpo.erros.join(' ') : '';
        this.importErro.set((corpo?.mensagem ?? corpo?.message ?? 'Não foi possível importar o arquivo.') + detalhes);
      }
    });
  }

  novaImportacao(): void {
    this.importResultado.set(null);
    this.importErro.set(null);
    this.importFileName.set(null);
    this.importFileContent.set(null);
  }

  toggleTodos(event: any): void {
    const checked = event.checked;
    this.exportSel.km = checked;
    this.exportSel.manutencoes = checked;
    this.exportSel.combustivel = checked;
    this.exportSel.tarefas = checked;
  }

  confirmarExport(): void {
    const formato = this.exportFormato();
    const selCount = [this.exportSel.km, this.exportSel.manutencoes, this.exportSel.combustivel, this.exportSel.tarefas].filter(Boolean).length;

    if (selCount > 1) {
      this.exportarUnificado(formato);
    } else {
      if (this.exportSel.km) this.exportarRelatorioKM(formato);
      if (this.exportSel.manutencoes) this.exportarRelatorioManutencoes(formato);
      if (this.exportSel.combustivel) this.exportarRelatorioCombustivel(formato);
      if (this.exportSel.tarefas) this.exportarRelatorioTarefas(formato);
    }

    this.snack.open(`Relatório(s) exportado(s) em ${formato.toUpperCase()}!`, '', { duration: 4000 });
    this.fecharExportModal();
  }

  private exportarUnificado(formato: string): void {
    const secoes: { titulo: string; dados: string[][] }[] = [];

    if (this.exportSel.km) {
      secoes.push({ titulo: 'Relatório de KM (Esperado vs Real)', dados: this.dadosKM() });
    }
    if (this.exportSel.manutencoes) {
      secoes.push({ titulo: 'Relatório de Manutenções', dados: this.dadosManutencoes() });
    }
    if (this.exportSel.combustivel) {
      secoes.push({ titulo: 'Relatório de Combustível', dados: this.dadosCombustivel() });
    }
    if (this.exportSel.tarefas) {
      secoes.push({ titulo: 'Histórico de Viagens', dados: this.dadosTarefas() });
    }

    if (formato === 'csv') {
      this.gerarCSVUnificado(secoes, 'relatorio_completo');
    } else if (formato === 'xlsx') {
      this.gerarXLSXUnificado(secoes, 'relatorio_completo');
    } else if (formato === 'pdf') {
      this.gerarPDFUnificado(secoes, 'relatorio_completo');
    }
  }

  private dadosKM(): string[][] {
    const header = ['Rota', 'KM Esperada', 'KM Real', 'Variação'];
    const rows = this.tarefasConcluidas().map(t => [
      `${t.descricaoOrigem} → ${t.descricaoDestino}`,
      t.kmEsperada ? Number(t.kmEsperada).toFixed(2) : '—',
      t.kmRodada ? Number(t.kmRodada).toFixed(2) : '—',
      (t.kmEsperada && t.kmRodada) ? this.calcVar(t).toFixed(2) : '—'
    ]);
    rows.push(['TOTAL', this.totalEsperado().toFixed(2), this.totalReal().toFixed(2), this.totalVar().toFixed(2)]);
    return [header, ...rows];
  }

  private dadosManutencoes(): string[][] {
    const header = ['Veículo', 'Data', 'Tipo', 'Descrição', 'Valor (R$)', 'Oficina'];
    const rows = this.manutencoes().map(m => [
      m.placaVeiculo || '—',
      m.dataManutencao || '—',
      m.tipoManutencao === 'PREVENTIVA' ? 'Preventiva' : 'Corretiva',
      m.descricao,
      Number(m.valorTotal).toFixed(2),
      m.oficina || '—'
    ]);
    rows.push(['TOTAL', '', '', '', this.totalManutencoes().toFixed(2), '']);
    return [header, ...rows];
  }

  private dadosCombustivel(): string[][] {
    const header = ['Veículo', 'Data', 'Combustível', 'Litros/kWh', 'Valor Total (R$)', 'Posto/Local'];
    const rows = this.consumos().map(c => [
      c.placaVeiculo || '—',
      c.dataAbastecimento ? new Date(c.dataAbastecimento).toLocaleDateString('pt-BR') : '—',
      c.tipoCombustivel,
      Number(c.litrosKwh).toFixed(2),
      Number(c.valorTotal).toFixed(2),
      c.postoLocal || '—'
    ]);
    rows.push(['TOTAL', '', '', '', this.totalCombustivel().toFixed(2), '']);
    return [header, ...rows];
  }

  private dadosTarefas(): string[][] {
    const header = ['ID', 'Veículo', 'Origem', 'Destino', 'Motorista', 'Status', 'KM Esperada', 'KM Rodada', 'Data Início', 'Data Fim'];
    const todas = this.todasTarefas();
    const rows = todas.map(t => [
      String(t.id ?? '—'),
      t.placaVeiculo || '—',
      t.descricaoOrigem,
      t.descricaoDestino,
      t.nomeMotorista || '—',
      t.statusTarefa,
      t.kmEsperada ? Number(t.kmEsperada).toFixed(2) : '—',
      t.kmRodada ? Number(t.kmRodada).toFixed(2) : '—',
      t.dataInicio ? new Date(t.dataInicio).toLocaleString('pt-BR') : '—',
      t.dataFim ? new Date(t.dataFim).toLocaleString('pt-BR') : '—'
    ]);
    return [header, ...rows];
  }

  private exportarRelatorioKM(fmt: string): void {
    this.gerarArquivo(this.dadosKM(), 'relatorio_km', fmt);
  }
  private exportarRelatorioManutencoes(fmt: string): void {
    this.gerarArquivo(this.dadosManutencoes(), 'relatorio_manutencoes', fmt);
  }
  private exportarRelatorioCombustivel(fmt: string): void {
    this.gerarArquivo(this.dadosCombustivel(), 'relatorio_combustivel', fmt);
  }
  private exportarRelatorioTarefas(fmt: string): void {
    this.gerarArquivo(this.dadosTarefas(), 'relatorio_tarefas', fmt);
  }

  private gerarCSVUnificado(secoes: { titulo: string; dados: string[][] }[], nome: string): void {
    let csv = '';
    secoes.forEach(sec => {
      csv += `"${sec.titulo}"\n`;
      csv += sec.dados.map(row =>
        row.map(cell => `"${(cell || '').replace(/"/g, '""')}"`).join(';')
      ).join('\n');
      csv += '\n\n';
    });
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    this.download(blob, `${nome}.csv`);
  }

  private gerarXLSXUnificado(secoes: { titulo: string; dados: string[][] }[], nome: string): void {
    let body = '';
    secoes.forEach(sec => {
      body += `<tr><td colspan="99" style="font-weight:bold;background:#1F3A5F;color:white;">${sec.titulo}</td></tr>`;
      body += sec.dados.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('');
      body += '<tr><td colspan="99">&nbsp;</td></tr>';
    });
    const html = `
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="UTF-8"></head><body><table border="1">${body}</table></body></html>`;
    const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    this.download(blob, `${nome}.xls`);
  }

  private gerarPDFUnificado(secoes: { titulo: string; dados: string[][] }[], nome: string): void {
    const win = window.open('', '_blank');
    if (!win) return;
    let body = '';
    secoes.forEach(sec => {
      body += `<h2>${sec.titulo}</h2><table>`;
      body += sec.dados.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('');
      body += '</table><div style="page-break-after: always;"></div>';
    });
    const html = `
<html><head><meta charset="UTF-8"><title>${nome}</title>
<style>
  body { font-family: 'Segoe UI', Arial, sans-serif; padding: 40px; }
  h2 { font-size: 16px; color: #1A1A2E; margin: 20px 0 10px; }
  table { width: 100%; border-collapse: collapse; font-size: 11px; margin-bottom: 20px; }
  th { background: #F8F9FA; padding: 6px 8px; text-align: left; font-weight: 700; border: 1px solid #E0E0E0; }
  td { padding: 4px 8px; border: 1px solid #E0E0E0; }
  tr:first-child td { font-weight: 700; background: #F8F9FA; }
  .footer { margin-top: 30px; font-size: 10px; color: #9E9E9E; }
</style></head><body>
<h1 style="font-size:20px;color:#1F3A5F;">Relatório Completo — SisTran</h1>
${body}
<p class="footer">Gerado em ${new Date().toLocaleString('pt-BR')} — SisTran</p>
<script>window.onload = () => { window.print(); }</script>
</body></html>`;
    win.document.write(html);
    win.document.close();
  }

  private gerarArquivo(dados: string[][], nomeArquivo: string, formato: string): void {
    if (formato === 'csv') {
      this.gerarCSV(dados, nomeArquivo);
    } else if (formato === 'xlsx') {
      this.gerarXLSX(dados, nomeArquivo);
    } else if (formato === 'pdf') {
      this.gerarPDF(dados, nomeArquivo);
    }
  }

  private gerarCSV(dados: string[][], nome: string): void {
    const csv = dados.map(row =>
      row.map(cell => `"${(cell || '').replace(/"/g, '""')}"`).join(';')
    ).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    this.download(blob, `${nome}.csv`);
  }

  private gerarXLSX(dados: string[][], nome: string): void {
    const html = `
<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head><meta charset="UTF-8"></head><body><table border="1">
${dados.map(row => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}
</table></body></html>`;
    const blob = new Blob([html], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    this.download(blob, `${nome}.xls`);
  }

  private gerarPDF(dados: string[][], nome: string): void {
    const win = window.open('', '_blank');
    if (!win) return;
    const html = `
<html><head><meta charset="UTF-8"><title>${nome}</title>
<style>
  body { font-family: 'Segoe UI', Arial, sans-serif; padding: 40px; }
  h1 { font-size: 18px; color: #1A1A2E; margin-bottom: 20px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th { background: #F8F9FA; padding: 8px 10px; text-align: left; font-weight: 700; border: 1px solid #E0E0E0; }
  td { padding: 6px 10px; border: 1px solid #E0E0E0; }
  tr:last-child td { font-weight: 700; background: #F8F9FA; }
  .footer { margin-top: 30px; font-size: 10px; color: #9E9E9E; }
</style></head><body>
<h1>${nome.replace(/_/g, ' ').toUpperCase()}</h1>
<table>
  ${dados.map((row, i) => `<tr>${row.map(cell => `<td>${cell}</td>`).join('')}</tr>`).join('')}
</table>
<p class="footer">Gerado em ${new Date().toLocaleString('pt-BR')} — SisTran</p>
<script>window.onload = () => { window.print(); }</script>
</body></html>`;
    win.document.write(html);
    win.document.close();
  }

  private download(blob: Blob, filename: string): void {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    URL.revokeObjectURL(link.href);
  }
}