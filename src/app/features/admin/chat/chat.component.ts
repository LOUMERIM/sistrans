import { AfterViewChecked, Component, ElementRef, OnDestroy, OnInit, ViewChild, signal, computed } from '@angular/core';
import { ConfirmService } from '../../../core/services/confirm.service';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatMenuModule } from '@angular/material/menu'; // Adicionado para o menu de status
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { MatTooltipModule } from '@angular/material/tooltip';
import { Subscription, interval, switchMap, filter } from 'rxjs';
import { ChatService } from '../../../core/services/chat.service';
import { ConversaChat, MensagemChat } from '../../../core/models/chat.model';

// Polling desacoplado: a conversa ABERTA puxa só as mensagens num intervalo
// curto (quase tempo real); a LISTA — que roda o agregado pesado de prévia +
// não lidas — fica num intervalo bem maior. Ambos pausam quando a aba está em
// segundo plano (visibilitychange), para não gerar tráfego à toa.
const INTERVALO_LISTA = 12000;  // lista de conversas (prévia/não lidas)
const INTERVALO_THREAD = 3000;  // mensagens da conversa aberta

@Component({
  selector: 'app-chat-admin',
  standalone: true,
  imports: [
    CommonModule, FormsModule, MatIconModule, MatButtonModule,
    MatFormFieldModule, MatInputModule, MatSelectModule, MatMenuModule,
    MatProgressSpinnerModule, MatSnackBarModule, MatTooltipModule
  ],
  template: `
    <div class="page-container">
      @if (!conversaAtiva()) {
        <div class="page-header">
          <div>
            <h1>Mensagens Rápidas</h1>
            <p>Comunique-se diretamente com os motoristas das viagens</p>
          </div>
        </div>

        <!-- BARRA DE BUSCA UNIFICADA E FILTROS -->
        <div class="filter-card">
          <div class="filter-bar">
            
            <mat-form-field appearance="outline" class="search-field">
              <mat-icon matPrefix style="margin-right: 8px; color: var(--tms-text-muted);">search</mat-icon>
              <input matInput [ngModel]="filtroBusca()" (ngModelChange)="filtroBusca.set($event)" placeholder="Buscar motorista, placa ou rota...">
            </mat-form-field>

            <button mat-icon-button [matMenuTriggerFor]="statusMenu" matTooltip="Filtrar por Status" class="filter-btn" [class.active-filter]="filtroStatus() !== ''">
              <mat-icon>filter_list</mat-icon>
            </button>

            <!-- MENU DE STATUS SUSPENSO -->
            <mat-menu #statusMenu="matMenu">
              <button mat-menu-item (click)="filtroStatus.set('')">
                <mat-icon [style.visibility]="filtroStatus() === '' ? 'visible' : 'hidden'">check</mat-icon>
                <span>Todas as Viagens</span>
              </button>
              <button mat-menu-item (click)="filtroStatus.set('EM_ANDAMENTO')">
                <mat-icon [style.visibility]="filtroStatus() === 'EM_ANDAMENTO' ? 'visible' : 'hidden'">check</mat-icon>
                <span>Em Andamento</span>
              </button>
              <button mat-menu-item (click)="filtroStatus.set('AGENDADA')">
                <mat-icon [style.visibility]="filtroStatus() === 'AGENDADA' ? 'visible' : 'hidden'">check</mat-icon>
                <span>Agendadas</span>
              </button>
              <button mat-menu-item (click)="filtroStatus.set('CONCLUIDA')">
                <mat-icon [style.visibility]="filtroStatus() === 'CONCLUIDA' ? 'visible' : 'hidden'">check</mat-icon>
                <span>Concluídas</span>
              </button>
            </mat-menu>

          </div>
        </div>

        @if (carregando()) {
          <div class="loading"><mat-spinner diameter="40"/></div>
        } @else {
          <div class="conversas-grid">
            @for (c of conversasFiltradas(); track c.tarefaId) {
              <button type="button" class="conversa-card" [ngClass]="c.statusTarefa" (click)="abrir(c)">
                <div class="card-top">
                  <div class="card-motorista">
                    <!-- AVATAR COM INICIAIS E COR DINÂMICA -->
                    <div class="avatar" [style.background]="getAvatarColor(c.motoristaNome)">
                      {{ getInitials(c.motoristaNome) }}
                    </div>
                    <span class="nome-motorista">{{ c.motoristaNome || 'Motorista não atribuído' }}</span>
                  </div>
                  <div class="card-badges">
                    <span class="status-chip" [ngClass]="chipClass(c.statusTarefa)">{{ statusLabel(c.statusTarefa) }}</span>
                    @if (c.naoLidas > 0) { <span class="badge">{{ c.naoLidas }}</span> }
                  </div>
                </div>
                
                <div class="rota">{{ c.descricaoOrigem }} → {{ c.descricaoDestino }}</div>
                
                @if (c.placaVeiculo) {
                  <div class="veiculo"><mat-icon>directions_car</mat-icon> {{ c.placaVeiculo }}</div>
                }
                
                <div class="previa">
                  @if (c.ultimaMensagem) {
                    <strong>{{ c.ultimoRemetente === 'ADMIN' ? 'Você: ' : (c.motoristaNome ? (c.motoristaNome.split(' ')[0] + ': ') : 'Motorista: ') }}</strong>
                    {{ c.ultimaMensagem }}
                  } @else {
                    <em>Nenhuma mensagem ainda — toque para iniciar</em>
                  }
                </div>
              </button>
            } @empty {
              <div class="empty-state">
                <mat-icon>forum</mat-icon>
                <p>Nenhuma conversa encontrada.</p>
                <p class="empty-sub">As conversas aparecem automaticamente quando há viagens agendadas ou em andamento.</p>
              </div>
            }
          </div>
        }
      } @else {
        <!-- TELA DE CONVERSA (THREAD) -->
        <div class="thread">
          <header class="thread-header">
            <button mat-icon-button (click)="voltar()" aria-label="Voltar" matTooltip="Voltar para a lista">
              <mat-icon>arrow_back</mat-icon>
            </button>
            
            <div class="thread-avatar" [style.background]="getAvatarColor(conversaAtiva()!.motoristaNome)">
              {{ getInitials(conversaAtiva()!.motoristaNome) }}
            </div>
            
            <div class="thread-titulo">
              <strong>{{ conversaAtiva()!.motoristaNome || 'Motorista' }}</strong>
              <span class="thread-sub">{{ conversaAtiva()!.descricaoOrigem }} → {{ conversaAtiva()!.descricaoDestino }}</span>
            </div>
            
            <span class="status-chip" [ngClass]="chipClass(conversaAtiva()!.statusTarefa)">
              {{ statusLabel(conversaAtiva()!.statusTarefa) }}
            </span>
          </header>

          <div class="mensagens" #painelMensagens>
            @if (carregandoMensagens()) {
              <div class="loading"><mat-spinner diameter="32"/></div>
            } @else {
              @for (m of mensagens(); track m.id) {
                <div class="bolha-wrap" [class.propria]="m.remetenteTipo === 'ADMIN'">
                  <div class="bolha" [class.redigida]="m.redigida">
                    <span class="remetente">{{ m.remetenteTipo === 'ADMIN' ? 'Você' : m.remetenteNome }}</span>
                    <p>{{ m.conteudo }}</p>
                    <div class="bolha-foot">
                      <span class="hora">{{ m.createdAt | date:'dd/MM HH:mm' }}</span>
                      @if (m.remetenteTipo === 'MOTORISTA' && !m.redigida) {
                        <button class="btn-redigir" (click)="redigir(m)" matTooltip="Tarjar mensagem (LGPD)">
                          <mat-icon>shield</mat-icon>
                        </button>
                      }
                    </div>
                  </div>
                </div>
              } @empty {
                <div class="sem-mensagens">
                  <mat-icon>waving_hand</mat-icon>
                  <p>Nenhuma mensagem ainda.<br>Escreva abaixo para falar com o motorista.</p>
                </div>
              }
            }
          </div>

          @if (somenteLeitura()) {
            <footer class="composer composer-leitura">
              <mat-icon>lock</mat-icon>
              <span>Viagem concluída — conversa em modo somente leitura. O motorista não vê mais esta conversa.</span>
            </footer>
          } @else {
            <footer class="composer">
              <div class="composer-linha">
                <textarea rows="1" placeholder="Escreva uma mensagem..."
                          [(ngModel)]="rascunho" [disabled]="enviando()"
                          (keydown.enter)="onEnter($event)"></textarea>
                <button mat-mini-fab color="primary" class="btn-enviar"
                        (click)="enviar()" [disabled]="!rascunho.trim() || enviando()">
                  <mat-icon>send</mat-icon>
                </button>
              </div>
            </footer>
          }
        </div>
      }
    </div>
  `,
  styles: [`
    .page-container {
      max-width: 800px;
      margin: 0 auto;
      display: flex;
      flex-direction: column;
      height: 100%;
      background: var(--color-surface); /* Evita vazamento do fundo */
    }

    .page-header {
      margin-bottom: 16px;
    }

    .page-header h1 {
      font-size: 20px;
      font-weight: 700;
      color: var(--tms-text-strong);
      margin: 0;
    }

    .page-header p {
      color: var(--tms-text-secondary);
      margin-top: 4px;
      font-size: 13px;
    }

    .filter-card {
      background: var(--tms-surface);
      border-radius: 12px;
      margin-bottom: 20px;
      border: 1px solid var(--tms-border);
      box-shadow: var(--tms-shadow-sm);
      overflow: hidden;
      flex-shrink: 0;
    }

    .filter-bar {
      display: flex;
      gap: 12px;
      align-items: center;
      padding: 12px 16px;
    }

    .search-field {
      flex: 1;
    }

    .filter-btn {
      color: var(--tms-text-secondary);
      transition: color 0.2s, background 0.2s;
    }

    .filter-btn.active-filter {
      color: var(--tms-primary-blue);
      background: var(--tms-info-bg);
    }

    ::ng-deep .filter-bar .mat-mdc-form-field-subscript-wrapper {
      display: none !important;
    }
    ::ng-deep .search-field .mdc-text-field--outlined {
      border-radius: 8px;
    }

    .loading {
      display: grid;
      place-items: center;
      height: 160px;
    }

    .conversas-grid {
      display: flex;
      flex-direction: column;
      gap: 12px;
      padding-bottom: 16px;
    }

    .conversa-card {
      width: 100%;
      text-align: left;
      cursor: pointer;
      background: var(--tms-surface);
      border: 1px solid var(--tms-border);
      border-radius: 12px;
      padding: 16px;
      box-shadow: var(--tms-shadow-sm);
      border-left: 4px solid var(--tms-neutral);
      transition: transform 0.15s, border-color 0.2s, background-color 0.2s;
    }

    .conversa-card:hover {
      background: var(--tms-surface-alt);
      border-color: var(--tms-primary-blue);
      transform: translateY(-1px);
    }

    .conversa-card.EM_ANDAMENTO { border-left-color: var(--tms-info); }
    .conversa-card.AGENDADA { border-left-color: var(--tms-purple); }
    .conversa-card.CONCLUIDA { border-left-color: var(--tms-success); opacity: 0.85; }

    .card-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 8px;
      gap: 8px;
    }

    .card-motorista {
      display: flex;
      align-items: center;
      gap: 10px;
      min-width: 0;
    }

    /* Avatares Dinâmicos */
    .avatar, .thread-avatar {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      display: grid;
      place-items: center;
      flex-shrink: 0;
      color: #ffffff;
      font-weight: 700;
      font-size: 13px;
      letter-spacing: 0.5px;
      box-shadow: inset 0 0 0 1px rgba(0,0,0,0.1);
    }

    .card-motorista .nome-motorista {
      font-size: 15px;
      font-weight: 700;
      color: var(--tms-text-strong);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .card-badges {
      display: flex;
      align-items: center;
      gap: 6px;
      flex-shrink: 0;
    }

    .status-chip {
      font-size: 10px;
      font-weight: 700;
      padding: 4px 8px;
      border-radius: 10px;
      text-transform: uppercase;
      white-space: nowrap;
      letter-spacing: 0.5px;
    }

    .chip-agendada { background: var(--tms-purple-bg); color: var(--tms-purple); }
    .chip-em-andamento { background: var(--tms-info-bg); color: var(--tms-info); }
    .chip-concluida { background: var(--tms-success-bg); color: var(--tms-success); }

    .badge {
      background: var(--tms-danger);
      color: #fff;
      font-size: 11px;
      font-weight: 700;
      min-width: 20px;
      height: 20px;
      padding: 0 6px;
      border-radius: 10px;
      display: grid;
      place-items: center;
    }

    /* Ajuste de Hierarquia Visual (Rota mais suave) */
    .rota {
      font-size: 13px;
      font-weight: 500;
      color: var(--tms-text-secondary);
      margin-bottom: 6px;
      padding-left: 46px; /* Alinha com o texto, respeitando o espaço do avatar */
    }

    .veiculo {
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 12px;
      color: var(--tms-text-muted);
      margin-bottom: 8px;
      padding-left: 46px;
    }

    .veiculo mat-icon {
      font-size: 14px;
      width: 14px;
      height: 14px;
    }

    /* Snippet da mensagem com truncamento perfeito */
    .previa {
      font-size: 13px;
      color: var(--tms-text-secondary);
      margin-top: 10px;
      padding-left: 46px;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .previa strong {
      color: var(--tms-text-strong);
    }

    /* Thread (Chat) */
    .thread {
      display: flex;
      flex-direction: column;
      flex: 1;
      min-height: 500px;
      background: var(--tms-surface);
      border: 1px solid var(--tms-border);
      border-radius: 12px;
      overflow: hidden;
      box-shadow: var(--tms-shadow-md);
    }

    .thread-header {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 12px 16px;
      border-bottom: 1px solid var(--tms-border);
      background: var(--tms-surface-alt);
    }

    .thread-header button[mat-icon-button] {
      color: var(--tms-text-strong);
    }

    .thread-titulo {
      display: flex;
      flex-direction: column;
      min-width: 0;
      flex: 1;
    }

    .thread-titulo strong {
      font-size: 15px;
      font-weight: 700;
      color: var(--tms-text-strong);
    }

    .thread-sub {
      font-size: 12px;
      color: var(--tms-text-secondary);
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .mensagens {
      flex: 1;
      overflow-y: auto;
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      background: var(--tms-bg-page);
    }

    .bolha-wrap { display: flex; }
    .bolha-wrap.propria { justify-content: flex-end; }

    .bolha {
      max-width: 85%;
      padding: 10px 14px;
      border-radius: 16px;
      background: var(--tms-surface);
      border: 1px solid var(--tms-border);
      box-shadow: var(--tms-shadow-sm);
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .bolha .remetente {
      font-size: 11px;
      font-weight: 700;
      color: var(--tms-text-muted);
      text-transform: uppercase;
    }

    .bolha p {
      font-size: 14px;
      color: var(--tms-text-strong) !important;
      line-height: 1.5;
      margin: 0;
      white-space: pre-wrap;
      word-break: break-word;
    }

    .bolha .bolha-foot {
      display: flex;
      align-items: center;
      gap: 8px;
      align-self: flex-end;
      margin-top: 4px;
    }

    .bolha .hora { font-size: 10px; font-weight: 600; color: var(--tms-text-muted); }

    .bolha .btn-redigir {
      background: none; border: none; cursor: pointer; padding: 0;
      display: grid; place-items: center; opacity: 0.5; transition: opacity 0.2s;
    }
    .bolha .btn-redigir mat-icon { font-size: 14px; width: 14px; height: 14px; color: var(--tms-text-muted); }
    .bolha .btn-redigir:hover { opacity: 1; }
    .bolha .btn-redigir:hover mat-icon { color: var(--tms-danger); }
    .bolha.redigida p { font-style: italic; color: var(--tms-text-muted) !important; }

    .propria .bolha {
      background: var(--tms-primary-blue);
      border-color: var(--tms-primary-blue);
      border-bottom-right-radius: 4px;
    }
    .propria .bolha .remetente, .propria .bolha .hora { color: rgba(255, 255, 255, 0.7); }
    .propria .bolha p { color: #ffffff !important; }
    .propria .bolha.redigida p { color: rgba(255, 255, 255, 0.6) !important; }
    .bolha-wrap:not(.propria) .bolha { border-bottom-left-radius: 4px; }

    .sem-mensagens, .empty-state {
      flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center;
      gap: 12px; color: var(--tms-text-muted); text-align: center; padding: 20px;
    }
    .sem-mensagens mat-icon, .empty-state mat-icon { font-size: 48px; width: 48px; height: 48px; }

    .empty-sub { font-size: 13px; margin-top: 8px; max-width: 360px; line-height: 1.5; }

    .composer {
      display: flex; flex-direction: column; gap: 8px; padding: 12px 16px;
      border-top: 1px solid var(--tms-border); background: var(--tms-surface);
    }
    .composer-linha { display: flex; align-items: flex-end; gap: 12px; }
    .composer-leitura {
      flex-direction: row; align-items: center; gap: 10px;
      color: var(--tms-text-secondary); font-size: 13px;
      mat-icon { font-size: 18px; width: 18px; height: 18px; flex-shrink: 0; }
    }
    .composer textarea {
      flex: 1; resize: none; max-height: 120px; font-family: inherit; font-size: 14px;
      padding: 12px 16px; border-radius: 20px; border: 1px solid var(--tms-border);
      background: var(--tms-surface-subtle); color: var(--tms-text-strong); transition: border-color 0.2s;
    }
    .composer textarea:focus { outline: none; border-color: var(--tms-primary-blue); background: var(--tms-surface); }
    .btn-enviar { background-color: var(--tms-primary-blue) !important; flex-shrink: 0; }
    .btn-enviar mat-icon { color: #fff; }

    ::ng-deep html.dark-theme .mdc-text-field__input { color: #ffffff !important; color-scheme: dark !important; }
    ::ng-deep html.dark-theme .mdc-text-field__input::placeholder { color: #9ca3af !important; -webkit-text-fill-color: #9ca3af !important; }
    ::ng-deep html.dark-theme .composer textarea { color-scheme: dark !important; }

    @media (max-width: 768px) {
      .thread { height: calc(100vh - 120px); min-height: 80vh; }
      .bolha { max-width: 90%; }
    }
  `]
})
export class ChatComponent implements OnInit, OnDestroy, AfterViewChecked {

  @ViewChild('painelMensagens') painelMensagens?: ElementRef<HTMLDivElement>;

  carregando          = signal(true);
  carregandoMensagens = signal(false);
  enviando            = signal(false);
  redigindoId         = signal<number | null>(null);

  // Lista Original
  conversas     = signal<ConversaChat[]>([]);
  conversaAtiva = signal<ConversaChat | null>(null);
  mensagens     = signal<MensagemChat[]>([]);

  // Filtros Avançados
  filtroBusca = signal<string>('');
  filtroStatus = signal<string>('');

  rascunho = '';

  private rolarParaFim = false;
  private pollingLista?: Subscription;
  private pollingThread?: Subscription;

  // ── COMPUTEDS REATIVOS (Aplicam os filtros instantaneamente) ──
  temFiltroAtivo = computed(() => !!(this.filtroBusca() || this.filtroStatus()));

  conversasFiltradas = computed(() => {
    const busca = this.filtroBusca().toLowerCase();
    const status = this.filtroStatus();

    return this.conversas().filter(c => {
      // Filtro de Status
      if (status && c.statusTarefa !== status) return false;

      // Busca Inteligente Unificada
      if (busca) {
        const motorista = (c.motoristaNome || '').toLowerCase();
        const origem = (c.descricaoOrigem || '').toLowerCase();
        const destino = (c.descricaoDestino || '').toLowerCase();
        const placa = (c.placaVeiculo || '').toLowerCase();
        
        if (!motorista.includes(busca) && !origem.includes(busca) && !destino.includes(busca) && !placa.includes(busca)) {
          return false;
        }
      }
      return true;
    });
  });

  constructor(private svc: ChatService, private snack: MatSnackBar, private confirm: ConfirmService) {}

  ngOnInit(): void {
    this.carregarConversas(true);

    // LISTA: agregado pesado (prévia + não lidas). Intervalo grande.
    this.pollingLista = interval(INTERVALO_LISTA)
      .pipe(
        filter(() => document.visibilityState === 'visible'),
        switchMap(() => this.svc.listarConversas()),
      )
      .subscribe({
        next: lista => {
          this.conversas.set(lista);
          // Mantém a prévia/não lidas da conversa aberta sem perder o detalhe
          // (telefone) já carregado ao abrir.
          const ativa = this.conversaAtiva();
          if (ativa) {
            const atualizada = lista.find(c => c.tarefaId === ativa.tarefaId);
            if (atualizada) this.conversaAtiva.set({ ...ativa, ...atualizada });
          }
        },
        error: () => {}
      });

    // CONVERSA ABERTA: só as mensagens, num intervalo curto (quase tempo real).
    this.pollingThread = interval(INTERVALO_THREAD)
      .pipe(filter(() => document.visibilityState === 'visible' && !!this.conversaAtiva()))
      .subscribe(() => {
        const ativa = this.conversaAtiva();
        if (ativa) this.recarregarMensagens(ativa.tarefaId);
      });
  }

  ngOnDestroy(): void {
    this.pollingLista?.unsubscribe();
    this.pollingThread?.unsubscribe();
  }

  ngAfterViewChecked(): void {
    if (this.rolarParaFim && this.painelMensagens) {
      const el = this.painelMensagens.nativeElement;
      el.scrollTop = el.scrollHeight;
      this.rolarParaFim = false;
    }
  }

  limparFiltros(): void {
    this.filtroBusca.set('');
    this.filtroStatus.set('');
  }

  // GERADOR DE INICIAIS DO AVATAR
  getInitials(nome: string | undefined | null): string {
    if (!nome) return 'M'; // Default
    const parts = nome.trim().split(' ');
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }

  // GERADOR DE COR DINÂMICA PELO NOME
  getAvatarColor(nome: string | undefined | null): string {
    if (!nome) return 'var(--tms-text-muted)';
    let hash = 0;
    for (let i = 0; i < nome.length; i++) {
      hash = nome.charCodeAt(i) + ((hash << 5) - hash);
    }
    // Cria uma cor HSL vibrante baseada no hash numérico do nome
    const h = Math.abs(hash) % 360;
    return `hsl(${h}, 65%, 45%)`; 
  }

  private carregarConversas(primeiraCarga = false): void {
    if (primeiraCarga) this.carregando.set(true);
    this.svc.listarConversas().subscribe({
      next: lista => { this.conversas.set(lista); this.carregando.set(false); },
      error: () => { this.conversas.set([]); this.carregando.set(false); }
    });
  }

  abrir(c: ConversaChat): void {
    this.conversaAtiva.set(c);
    this.mensagens.set([]);
    this.carregandoMensagens.set(true);
    
    this.svc.buscarConversa(c.tarefaId).subscribe({
      next: detalhe => { this.conversaAtiva.set(detalhe); },
      error: () => {}
    });
    
    this.svc.listarMensagens(c.tarefaId).subscribe({
      next: lista => {
        this.mensagens.set(lista);
        this.carregandoMensagens.set(false);
        this.rolarParaFim = true;
        this.zerarNaoLidas(c.tarefaId);
      },
      error: () => {
        this.carregandoMensagens.set(false);
        this.snack.open('Não foi possível carregar a conversa.', '', { duration: 4000 });
      }
    });
  }

  voltar(): void {
    this.conversaAtiva.set(null);
    this.mensagens.set([]);
    this.carregarConversas();
  }

  private recarregarMensagens(tarefaId: number): void {
    this.svc.listarMensagens(tarefaId).subscribe({
      next: lista => {
        if (this.conversaAtiva()?.tarefaId !== tarefaId) return;
        const atuais = this.mensagens();
        const mudou = lista.length !== atuais.length ||
                      lista[lista.length - 1]?.id !== atuais[atuais.length - 1]?.id;
        if (!mudou) return;
        this.mensagens.set(lista);
        this.rolarParaFim = true;
        this.zerarNaoLidas(tarefaId);
      },
      error: () => {}
    });
  }

  private zerarNaoLidas(tarefaId: number): void {
    this.conversas.update(lista => lista.map(c => c.tarefaId === tarefaId ? { ...c, naoLidas: 0 } : c));
  }

  onEnter(event: Event): void {
    event.preventDefault();
    this.enviar();
  }

  /** Viagem concluída = conversa só leitura (motorista já nem enxerga mais essa conversa). */
  somenteLeitura(): boolean {
    return this.conversaAtiva()?.statusTarefa === 'CONCLUIDA';
  }

  enviar(): void {
    const ativa = this.conversaAtiva();
    const texto = this.rascunho.trim();
    if (!ativa || !texto || this.enviando() || this.somenteLeitura()) return;

    this.enviando.set(true);
    this.svc.enviar(ativa.tarefaId, texto).subscribe({
      next: msg => {
        this.mensagens.update(lista => [...lista, msg]);
        this.rascunho = '';
        this.enviando.set(false);
        this.rolarParaFim = true;
      },
      error: (e) => {
        this.enviando.set(false);
        this.snack.open(e?.error?.mensagem ?? 'Erro ao enviar a mensagem.', '', { duration: 4000 });
      }
    });
  }

  async redigir(m: MensagemChat): Promise<void> {
    if (m.redigida || this.redigindoId() !== null) return;
    if (!await this.confirm.ask({
      titulo: 'Tarjar mensagem',
      mensagem: 'Tarjar esta mensagem? O conteúdo original será substituído e não poderá ser recuperado.',
      textoConfirmar: 'Tarjar',
      perigo: true,
    })) return;
    this.redigindoId.set(m.id);
    this.svc.redigir(m.id).subscribe({
      next: atualizada => {
        this.mensagens.update(lista => lista.map(x => x.id === atualizada.id ? atualizada : x));
        this.redigindoId.set(null);
        this.snack.open('Mensagem tarjada.', '', { duration: 3000 });
      },
      error: () => {
        this.redigindoId.set(null);
        this.snack.open('Não foi possível tarjar a mensagem.', '', { duration: 4000 });
      }
    });
  }

  chipClass(s: string): string {
    return { AGENDADA: 'chip-agendada', EM_ANDAMENTO: 'chip-em-andamento', CONCLUIDA: 'chip-concluida' }[s] ?? '';
  }

  statusLabel(s: string): string {
    return { AGENDADA: 'Agendada', EM_ANDAMENTO: 'Em andamento', CONCLUIDA: 'Concluída' }[s] ?? s;
  }
}