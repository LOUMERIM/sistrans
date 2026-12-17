import { Component, OnInit, AfterViewInit, OnDestroy, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { FormsModule } from '@angular/forms';
import * as L from 'leaflet';
import { TarefaService } from '../../../core/services/tarefa.service';
import { RastreamentoService } from '../../../core/services/rastreamento.service';
import { Tarefa } from '../../../core/models/tarefa.model';
import { Posicao } from '../../../core/models/rastreamento.model';

@Component({
  selector: 'app-rastreamento',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatButtonModule, MatSlideToggleModule],
  template: `
    <div class="page-header">
      <div>
        <h1><mat-icon>my_location</mat-icon> Rastreamento</h1>
        <p>Acompanhe a posição e a rota das viagens em tempo real</p>
      </div>
      @if (selecionada()?.statusTarefa === 'EM_ANDAMENTO') {
        <mat-slide-toggle [(ngModel)]="auto" (change)="alternarAuto()" color="primary">
          Atualizar ao vivo
        </mat-slide-toggle>
      }
    </div>

    <!-- Layout com largura de coluna dinâmica controlada por arraste -->
    <div class="layout" [style.grid-template-columns]="sidebarWidth() + 'px 1fr'">
      
      <!-- Lista de viagens rastreáveis -->
      <aside class="lista">
        <div class="lista-header">
          <span class="titulo-lista">Viagens ({{ tarefas().length }})</span>
        </div>

        <!-- Conteúdo que aumenta o zoom proporcionalmente ao arrastar a largura -->
        <div class="lista-conteudo" [style.transform]="'scale(' + escalaConteudo() + ')'" [style.transform-origin]="'top left'" [style.width.%]="(100 / escalaConteudo())">
          @if (tarefas().length === 0) {
            <div class="vazio-lista">Nenhuma viagem em andamento ou concluída.</div>
          }

          @for (t of tarefas(); track t.id) {
            <button class="item" [class.ativo]="selecionada()?.id === t.id" (click)="selecionar(t)">
              <div class="item-topo">
                <span class="badge" [class.andamento]="t.statusTarefa === 'EM_ANDAMENTO'"
                      [class.concluida]="t.statusTarefa === 'CONCLUIDA'">
                  {{ t.statusTarefa === 'EM_ANDAMENTO' ? 'Em andamento' : 'Concluída' }}
                </span>
                <span class="item-id">#{{ t.id }}</span>
              </div>
              <div class="item-rota">
                <mat-icon>trip_origin</mat-icon> {{ t.descricaoOrigem }}
              </div>
              <div class="item-rota">
                <mat-icon>place</mat-icon> {{ t.descricaoDestino }}
              </div>
              <div class="item-meta">
                <span><mat-icon>person</mat-icon> {{ t.nomeMotorista || '— sem motorista —' }}</span>
                @if (t.placaVeiculo) { <span><mat-icon>directions_car</mat-icon> {{ t.placaVeiculo }}</span> }
              </div>
            </button>
          }
        </div>

        <!-- ALÇA DE PREENCHIMENTO / REDIMENSIONAMENTO -->
        <div class="resize-handle" (mousedown)="iniciarRedimensionamento($event)" title="Arraste para redimensionar"></div>
      </aside>

      <!-- Mapa -->
      <section class="mapa-wrap">
        <div id="mapa" class="mapa"></div>

        @if (!selecionada()) {
          <div class="overlay">
            <mat-icon>map</mat-icon>
            <span>Selecione uma viagem para ver no mapa</span>
          </div>
        } @else if (carregando()) {
          <div class="overlay">
            <mat-icon class="girando">progress_activity</mat-icon>
            <span>Carregando rota…</span>
          </div>
        } @else if (rota().length === 0 && !atual()) {
          <div class="overlay">
            <mat-icon>gps_off</mat-icon>
            <span>Sem posições para esta viagem.</span>
            <small>O motorista precisa ter um rastreador associado e enviar GPS.</small>
          </div>
        }

        @if (selecionada()?.statusTarefa === 'CONCLUIDA') {
          <div class="aviso-chat-encerrado">
            <mat-icon>chat</mat-icon>
            <span>Viagem concluída — o chat desta viagem foi encerrado automaticamente e não recebe mais mensagens do motorista.</span>
          </div>
        }

        @if (selecionada()) {
          <div class="info-bar">
            <div class="info-item">
              <mat-icon>route</mat-icon>
              <div><b>{{ rota().length }}</b><span>pontos</span></div>
            </div>
            @if (atual(); as a) {
              <div class="info-item">
                <mat-icon>speed</mat-icon>
                <div><b>{{ a.velocidadeKmh | number:'1.0-1' }}</b><span>km/h</span></div>
              </div>
              <div class="info-item">
                <mat-icon>schedule</mat-icon>
                <div><b>{{ a.momento | date:'HH:mm:ss' }}</b><span>última posição</span></div>
              </div>
              <div class="info-item coord">
                <mat-icon>my_location</mat-icon>
                <div><b>{{ a.latitude | number:'1.4-5' }}, {{ a.longitude | number:'1.4-5' }}</b><span>lat, lon</span></div>
              </div>
            } @else {
              <div class="info-item sem-sinal"><mat-icon>gps_not_fixed</mat-icon><span>sem sinal ao vivo</span></div>
            }
          </div>
        }
      </section>
    </div>
  `,
  styles: [`
    .page-header { display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:16px; flex-wrap:wrap; gap:12px; }
    .page-header h1 { display:flex; align-items:center; gap:8px; font-size:22px; color:var(--tms-text-strong); margin:0; }
    .page-header p { color:var(--tms-text-secondary); margin:4px 0 0; font-size:13px; }

    .layout { display:grid; grid-template-columns: 320px 1fr; gap:16px; height: calc(100vh - 170px); min-height:480px; }

    .lista { 
      background: var(--tms-surface); border: 1px solid var(--tms-border); border-radius:12px; 
      box-shadow: var(--tms-shadow-sm); overflow-y:auto; display:flex; flex-direction:column; 
      position: relative; 
    }

    .lista-conteudo {
      transform-origin: top left;
      transition: transform 0.05s linear;
    }
    
    .resize-handle {
      position: absolute; top: 0; right: 0; width: 8px; height: 100%;
      cursor: ew-resize; background: transparent; z-index: 30;
      transition: background 0.2s;
    }
    .resize-handle:hover, .resize-handle:active {
      background: var(--tms-primary-blue);
      opacity: 0.6;
    }

    .lista-header { 
      padding: 12px 16px; font-weight: 700; color: var(--tms-text-strong); 
      border-bottom: 1px solid var(--tms-border); position: sticky; top: 0; 
      background: var(--tms-surface); z-index: 10; display: flex; justify-content: space-between; align-items: center; 
    }
    .titulo-lista { font-size: 14px; }

    .vazio-lista { padding:24px 16px; color:var(--tms-text-secondary); font-size:13px; text-align:center; }

    .item { text-align:left; width:100%; border:none; background:none; cursor:pointer; padding:12px 16px; border-bottom:1px solid var(--tms-border); border-left:3px solid transparent; display:flex; flex-direction:column; gap:4px; transition: background-color .15s; }
    .item:hover { background:var(--tms-surface-alt); }
    .item.ativo { background:var(--tms-surface-alt); border-left-color:var(--tms-primary-blue); }
    .item-topo { display:flex; justify-content:space-between; align-items:center; }
    .item-id { color:var(--tms-text-secondary); font-size:12px; font-weight:700; }
    
    .badge { font-size:10.5px; font-weight:700; padding:2px 8px; border-radius:10px; color: #fff; }
    .badge.andamento { background: #347E4F; }
    :host-context(.dark-theme) .badge.andamento { background: #059669; }
    .badge.concluida { background:var(--tms-neutral, #616161); }

    .item-rota { display:flex; align-items:center; gap:6px; font-size:12.5px; color:var(--tms-text-strong); }
    .item-rota mat-icon { font-size:15px; width:15px; height:15px; color:var(--tms-primary-blue); }
    .item-meta { display:flex; gap:12px; flex-wrap:wrap; color:var(--tms-text-secondary); font-size:11.5px; margin-top:2px; }
    .item-meta span { display:flex; align-items:center; gap:3px; }
    .item-meta mat-icon { font-size:13px; width:13px; height:13px; }

    .mapa-wrap { position:relative; border-radius:12px; overflow:hidden; box-shadow:var(--tms-shadow-sm); border: 1px solid var(--tms-border); }
    .mapa { width:100%; height:100%; background:var(--tms-surface-subtle); }

    .overlay { 
      position:absolute; inset:0; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:12px;
      background:rgba(0,0,0,0.6); color:#fff; z-index:500; pointer-events:none; text-align:center; padding:20px; 
    }
    .overlay mat-icon { font-size:52px; width:52px; height:52px; color:#ffffff !important; }
    .overlay span { font-size:16px; font-weight:700; color:#ffffff !important; }
    .overlay small { font-size:12px; color:#e0e0e0 !important; }
    .girando { animation: girar 1s linear infinite; }
    @keyframes girar { to { transform: rotate(360deg); } }

    .aviso-chat-encerrado {
      position:absolute; left:12px; top:12px; right:12px; z-index:500;
      display:flex; align-items:center; gap:8px;
      background:var(--tms-surface); border:1px solid var(--tms-border); border-left:4px solid var(--tms-neutral, #616161);
      border-radius:10px; padding:10px 14px; box-shadow:var(--tms-shadow-md);
      mat-icon { color:var(--tms-text-secondary); font-size:20px; width:20px; height:20px; flex-shrink:0; }
      span { font-size:12.5px; color:var(--tms-text-secondary); line-height:1.4; }
    }

    .info-bar { position:absolute; left:12px; bottom:12px; right:12px; display:flex; gap:8px; flex-wrap:wrap;
                background:var(--tms-surface); border: 1px solid var(--tms-border); border-radius:10px; padding:10px 14px; box-shadow:var(--tms-shadow-md); z-index:500; }
    .info-item { display:flex; align-items:center; gap:8px; padding-right:14px; border-right:1px solid var(--tms-border); }
    .info-item:last-child { border-right:none; }
    .info-item mat-icon { color:var(--tms-primary-blue); font-size:20px; width:20px; height:20px; }
    .info-item b { font-size:15px; color:var(--tms-text-strong); display:block; line-height:1.1; }
    .info-item span { font-size:10.5px; color:var(--tms-text-secondary); text-transform:uppercase; letter-spacing:.4px; }
    .info-item.coord b { font-size:12px; }
    .info-item.sem-sinal { color:var(--tms-warning); } .info-item.sem-sinal mat-icon { color:var(--tms-warning); } .info-item.sem-sinal span { color:var(--tms-warning); }

    @media (max-width: 760px) {
      .layout { grid-template-columns: 1fr !important; height:auto; }
      .lista { max-height:240px; }
      .resize-handle { display: none; }
      .mapa-wrap { height:420px; }
    }

    /* Marcador de posição atual em forma de seta de navegação */
    :host ::ng-deep .marcador-seta {
      background: transparent;
      border: none;
    }
    :host ::ng-deep .seta-wrap {
      position: relative;
      width: 34px;
      height: 34px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: transform 0.3s ease;
    }
    :host ::ng-deep .seta-halo {
      position: absolute;
      width: 34px;
      height: 34px;
      border-radius: 50%;
      background: rgba(26, 115, 232, 0.18);
    }
    :host ::ng-deep .seta-wrap svg {
      position: relative;
      filter: drop-shadow(0 1px 2px rgba(0,0,0,0.35));
    }
  `]
})
export class RastreamentoComponent implements OnInit, AfterViewInit, OnDestroy {
  tarefas = signal<Tarefa[]>([]);
  selecionada = signal<Tarefa | null>(null);
  rota = signal<Posicao[]>([]);
  atual = signal<Posicao | null>(null);
  carregando = signal(false);
  auto = true;
  
  sidebarWidth = signal<number>(320);

  // Variáveis auxiliares para o cálculo do arraste por delta
  private startX = 0;
  private startWidth = 320;

  escalaConteudo = computed(() => {
    const w = this.sidebarWidth();
    return Math.min(1.4, Math.max(1, 1 + (w - 320) / 750));
  });

  private map?: L.Map;
  private camada?: L.LayerGroup;
  private intervalo?: ReturnType<typeof setInterval>;

  constructor(private tarefaSvc: TarefaService, private rastreioSvc: RastreamentoService) {}

  ngOnInit(): void { this.carregarTarefas(); }

  ngAfterViewInit(): void {
    this.map = L.map('mapa', { center: [2.8235, -60.6714], zoom: 13 });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap', maxZoom: 19
    }).addTo(this.map);
    this.camada = L.layerGroup().addTo(this.map);
    setTimeout(() => this.map?.invalidateSize(), 250);
  }

  ngOnDestroy(): void {
    this.pararAuto();
    this.map?.remove();
  }

  iniciarRedimensionamento(event: MouseEvent): void {
    event.preventDefault();
    this.startX = event.clientX;
    this.startWidth = this.sidebarWidth();
    window.addEventListener('mousemove', this.aoMoverMouse);
    window.addEventListener('mouseup', this.aoSoltarMouse);
  }

  private aoMoverMouse = (event: MouseEvent): void => {
    const deltaX = event.clientX - this.startX;
    const novaLargura = this.startWidth + deltaX;
    if (novaLargura >= 260 && novaLargura <= 700) {
      this.sidebarWidth.set(novaLargura);
      this.map?.invalidateSize();
    }
  };

  private aoSoltarMouse = (): void => {
    window.removeEventListener('mousemove', this.aoMoverMouse);
    window.removeEventListener('mouseup', this.aoSoltarMouse);
  };

  private carregarTarefas(): void {
    this.tarefaSvc.listar().subscribe({
      next: ts => {
        const ordem: Record<string, number> = { EM_ANDAMENTO: 0, CONCLUIDA: 1 };
        const rastreaveis = ts
          .filter(t => t.statusTarefa === 'EM_ANDAMENTO' || t.statusTarefa === 'CONCLUIDA')
          .sort((a, b) => (ordem[a.statusTarefa] - ordem[b.statusTarefa]) || ((b.id ?? 0) - (a.id ?? 0)));
        this.tarefas.set(rastreaveis);
      }
    });
  }

  selecionar(t: Tarefa): void {
    this.selecionada.set(t);
    this.rota.set([]);
    this.atual.set(null);
    this.pararAuto();
    this.carregar(t);
    if (t.statusTarefa === 'EM_ANDAMENTO' && this.auto) {
      this.intervalo = setInterval(() => this.carregar(t, true), 8000);
    }
  }

  alternarAuto(): void {
    const t = this.selecionada();
    if (this.auto && t && t.statusTarefa === 'EM_ANDAMENTO') {
      this.pararAuto();
      this.intervalo = setInterval(() => this.carregar(t, true), 8000);
    } else {
      this.pararAuto();
    }
  }

  private carregar(t: Tarefa, silencioso = false): void {
    if (t.id == null) return;
    if (!silencioso) this.carregando.set(true);

    this.rastreioSvc.rota(t.id).subscribe({
      next: pts => { this.rota.set(pts); this.carregando.set(false); this.desenhar(); },
      error: () => this.carregando.set(false)
    });
    this.rastreioSvc.posicaoAtual(t.id).subscribe({
      next: p => { this.atual.set(p); this.desenhar(); },
      error: () => this.atual.set(null)
    });
  }

  private desenhar(): void {
    if (!this.map || !this.camada) return;
    this.camada.clearLayers();

    const pontos = this.rota().map(p => [p.latitude, p.longitude] as L.LatLngTuple);

    if (pontos.length > 1) {
      L.polyline(pontos, { color: '#1F3A5F', weight: 4, opacity: 0.85 }).addTo(this.camada);
    }
    this.rota().forEach(p =>
      L.circleMarker([p.latitude, p.longitude], { radius: 3, color: '#1F3A5F', weight: 1, fillOpacity: 0.7 })
        .addTo(this.camada!));

    const a = this.atual();
    if (a) {
      const rumo = this.calcularRumoAtual();
      const icone = L.divIcon({
        className: 'marcador-seta',
        html: `
          <div class="seta-wrap" style="transform: rotate(${rumo}deg);">
            <div class="seta-halo"></div>
            <svg width="26" height="26" viewBox="0 0 24 24">
              <path d="M12,2L4.5,20.29L5.21,21L12,18L18.79,21L19.5,20.29L12,2Z"
                    fill="#1A73E8" stroke="#ffffff" stroke-width="1.6" stroke-linejoin="round"/>
            </svg>
          </div>
        `,
        iconSize: [34, 34],
        iconAnchor: [17, 17]
      });

      L.marker([a.latitude, a.longitude], { icon: icone, zIndexOffset: 1000 })
        .bindPopup(`Posição atual — ${a.velocidadeKmh.toFixed(1)} km/h`)
        .addTo(this.camada!);
    }

    const todos: L.LatLngTuple[] = [...pontos];
    if (a) todos.push([a.latitude, a.longitude]);
    if (todos.length) {
      this.map.invalidateSize();
      this.map.fitBounds(L.latLngBounds(todos), { padding: [40, 40], maxZoom: 16 });
    }
  }

  private calcularRumoAtual(): number {
    const pts = this.rota();
    const a = this.atual();
    if (!a) return 0;

    const candidatos = [...pts, { latitude: a.latitude, longitude: a.longitude }] as { latitude: number; longitude: number }[];
    for (let i = candidatos.length - 1; i > 0; i--) {
      const p2 = candidatos[i];
      const p1 = candidatos[i - 1];
      const dist = Math.hypot(p2.latitude - p1.latitude, p2.longitude - p1.longitude);
      if (dist > 0.00005) { // ~5 metros — ignora jitter do GPS parado
        return this.rumoEntre(p1.latitude, p1.longitude, p2.latitude, p2.longitude);
      }
    }
    return 0;
  }

  private rumoEntre(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const rad = Math.PI / 180;
    const y = Math.sin((lon2 - lon1) * rad) * Math.cos(lat2 * rad);
    const x = Math.cos(lat1 * rad) * Math.sin(lat2 * rad) -
              Math.sin(lat1 * rad) * Math.cos(lat2 * rad) * Math.cos((lon2 - lon1) * rad);
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  }

  private pararAuto(): void {
    if (this.intervalo) { clearInterval(this.intervalo); this.intervalo = undefined; }
  }
}