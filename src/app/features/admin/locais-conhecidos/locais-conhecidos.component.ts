import { Component, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatSnackBar, MatSnackBarModule } from '@angular/material/snack-bar';
import { ConfirmService } from '../../../core/services/confirm.service';
import { GeoService, EnderecoSugestao } from '../../../core/services/geo.service';
import {
  LocalConhecido, LocalConhecidoRequest, LocalConhecidoService, PrecisaoLocal, TipoLocalConhecido
} from '../../../core/services/local-conhecido.service';

interface Formulario {
  id: number | null;
  nome: string;
  apelidos: string;
  tipo: TipoLocalConhecido;
  municipio: string;
  endereco: string;
  latitude: string;
  longitude: string;
  precisao: PrecisaoLocal;
  ativo: boolean;
}

const VAZIO: Formulario = {
  id: null, nome: '', apelidos: '', tipo: 'OUTRO', municipio: '', endereco: '',
  latitude: '', longitude: '', precisao: 'EXATA', ativo: true
};

const ROTULO_TIPO: Record<string, string> = { ZONA: 'Unidade', POSTO: 'Posto', ORGAO: 'Sede', OUTRO: 'Outro' };
const ROTULO_ORIGEM: Record<string, string> = { SEED: 'Cadastro inicial', AGENDAMENTO: 'Agendamento', MANUAL: 'Manual' };

@Component({
  selector: 'app-locais-conhecidos',
  standalone: true,
  imports: [CommonModule, FormsModule, MatIconModule, MatButtonModule, MatSnackBarModule],
  template: `
    <div class="page-header">
      <div>
        <h1>Locais conhecidos</h1>
        <p>Unidades, postos e outros pontos que a busca de endereço precisa achar sempre, no lugar certo.</p>
      </div>
      <div class="acoes">
        <button mat-stroked-button (click)="sincronizar()" [disabled]="sincronizando()">
          <mat-icon>sync</mat-icon> {{ sincronizando() ? 'Sincronizando...' : 'Sincronizar com o agendamento' }}
        </button>
        <button mat-raised-button color="primary" (click)="novo()"><mat-icon>add</mat-icon> Novo local</button>
      </div>
    </div>

    @if (mensagemSync()) { <p class="aviso-sync" role="status">{{ mensagemSync() }}</p> }

    @if (form(); as f) {
      <section class="form-card" aria-label="Cadastro de local">
        <h2>{{ f.id ? 'Editar local' : 'Novo local' }}</h2>
        <div class="grade">
          <label class="campo largo">Nome *
            <input class="nome" [(ngModel)]="f.nome" maxlength="200" placeholder="Ex.: Unidade 1 — Campinas">
          </label>
          <label class="campo">Tipo
            <select [(ngModel)]="f.tipo">
              <option value="ZONA">Unidade</option><option value="POSTO">Posto externo</option>
              <option value="ORGAO">Sede</option><option value="OUTRO">Outro</option>
            </select>
          </label>
          <label class="campo">Município
            <input [(ngModel)]="f.municipio" maxlength="100" placeholder="Ex.: Campinas">
          </label>
          <label class="campo largo">Endereço
            <input [(ngModel)]="f.endereco" maxlength="255" placeholder="Ex.: Edifício Central — Av. das Flores, nº 760, Centro — CEP 13000-000">
          </label>
          <label class="campo largo">Outros nomes (separe com ponto e vírgula)
            <input [(ngModel)]="f.apelidos" maxlength="600" placeholder="Ex.: UN 1;Unidade 1;Unidade Campinas">
          </label>
        </div>

        <div class="buscar-mapa">
          <label class="campo largo">Achar as coordenadas no mapa
            <span class="linha">
              <input class="busca" [(ngModel)]="buscaMapa" (keyup.enter)="buscarNoMapa()" placeholder="Ex.: Avenida das Flores, Campinas">
              <button mat-stroked-button type="button" (click)="buscarNoMapa()" [disabled]="buscando()">Buscar</button>
            </span>
          </label>
          @if (sugestoes().length) {
            <ul class="sugestoes">
              @for (s of sugestoes(); track s.descricao) {
                <li><button type="button" (click)="usar(s)">{{ s.rotulo || s.descricao }} <small>{{ s.detalhe }}</small></button></li>
              }
            </ul>
          } @else if (buscou()) {
            <p class="sem-resultado">Nada encontrado. Informe as coordenadas à mão (no Google Maps: botão direito no ponto e copiar os números).</p>
          }
        </div>

        <div class="grade tres">
          <label class="campo">Latitude *
            <input class="lat" [(ngModel)]="f.latitude" inputmode="decimal" placeholder="-22.905600">
          </label>
          <label class="campo">Longitude *
            <input class="lon" [(ngModel)]="f.longitude" inputmode="decimal" placeholder="-47.060800">
          </label>
          <label class="campo">Precisão
            <select [(ngModel)]="f.precisao">
              <option value="EXATA">Exata (o prédio)</option><option value="RUA">Aproximada (a rua)</option><option value="CIDADE">Só a cidade</option>
            </select>
          </label>
        </div>
        @if (erroCoordenadas(f); as e) { <p class="erro" role="alert">{{ e }}</p> }
        @if (linkMapa(f); as l) { <p class="conferir"><a [href]="l" target="_blank" rel="noopener">Conferir o ponto no mapa</a></p> }
        <label class="ativo"><input type="checkbox" [(ngModel)]="f.ativo"> Aparece na busca</label>
        @if (f.id && editandoOrigem() !== 'MANUAL') {
          <p class="nota">Ao salvar, este local passa a ser <strong>manual</strong>: a sincronização com o agendamento deixa de alterá-lo.</p>
        }
        <div class="rodape-form">
          <button mat-raised-button color="primary" (click)="salvar()" [disabled]="salvando() || !!erroCoordenadas(f)">{{ salvando() ? 'Salvando...' : 'Salvar' }}</button>
          <button mat-button (click)="cancelar()">Cancelar</button>
        </div>
      </section>
    }

    <div class="tabela-wrap">
      <table class="tabela">
        <thead><tr><th>Nome</th><th>Tipo</th><th>Município</th><th>Endereço</th><th>Precisão</th><th>Origem</th><th></th></tr></thead>
        <tbody>
          @for (l of locais(); track l.id) {
            <tr [class.inativo]="!l.ativo">
              <td><strong>{{ l.nome }}</strong>@if (!l.ativo) { <span class="tag">fora da busca</span> }</td>
              <td>{{ rotuloTipo(l.tipo) }}</td>
              <td>{{ l.municipio }}</td>
              <td class="endereco">{{ l.endereco }}</td>
              <td><span class="prec" [class.aprox]="l.precisao !== 'EXATA'">{{ l.precisao }}</span></td>
              <td>{{ rotuloOrigem(l.origem) }}</td>
              <td class="acoes-linha">
                <button mat-icon-button (click)="editar(l)" aria-label="Editar"><mat-icon>edit</mat-icon></button>
                <button mat-icon-button (click)="excluir(l)" aria-label="Excluir"><mat-icon>delete</mat-icon></button>
              </td>
            </tr>
          } @empty {
            <tr><td colspan="7" class="vazio">Nenhum local cadastrado.</td></tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styles: [`
    .page-header { margin-bottom: 20px; display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap;
      h1 { font-size: 24px; font-weight: 700; color: var(--tms-text-strong); margin: 0; }
      p { color: var(--tms-text-secondary); margin-top: 4px; } }
    .acoes { display: flex; gap: 8px; flex-wrap: wrap; }
    .aviso-sync { background: var(--tms-surface-alt); border: 1px solid var(--tms-border); border-radius: 8px; padding: 10px 14px; color: var(--tms-text-strong); }
    .form-card { background: var(--tms-surface); border: 1px solid var(--tms-border); border-radius: 12px; padding: 16px 20px; margin-bottom: 20px;
      box-shadow: var(--tms-shadow-sm); h2 { margin: 0 0 12px; font-size: 18px; color: var(--tms-text-strong); } }
    .grade { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 12px; &.tres { grid-template-columns: 1fr 1fr 1fr; } }
    .campo { display: flex; flex-direction: column; gap: 4px; font-size: 12px; font-weight: 600; color: var(--tms-text-label); &.largo { grid-column: 1 / -1; } }
    .campo input, .campo select { padding: 9px 10px; border: 1px solid var(--tms-border); border-radius: 8px; background: var(--tms-surface);
      color: var(--tms-text-strong); font: inherit; font-weight: 400; }
    .linha { display: flex; gap: 8px; align-items: center; .busca { flex: 1; } }
    .buscar-mapa { border: 1px dashed var(--tms-border); border-radius: 8px; padding: 10px; margin-bottom: 12px; }
    .sugestoes { list-style: none; margin: 8px 0 0; padding: 0; display: flex; flex-direction: column; gap: 4px;
      button { width: 100%; text-align: left; padding: 6px 10px; border: 1px solid var(--tms-border); border-radius: 6px; background: var(--tms-surface);
        color: var(--tms-text-strong); cursor: pointer; small { display: block; opacity: .7; } } }
    .sem-resultado, .nota { font-size: 12px; color: var(--tms-text-secondary); }
    .erro { color: var(--tms-danger); font-size: 12px; margin: 0 0 8px; }
    .conferir { font-size: 12px; margin: 0 0 8px; }
    .ativo { display: flex; gap: 6px; align-items: center; font-size: 13px; margin-bottom: 8px; color: var(--tms-text-strong); }
    .rodape-form { display: flex; gap: 8px; }
    .tabela-wrap { overflow-x: auto; background: var(--tms-surface); border: 1px solid var(--tms-border); border-radius: 12px; }
    .tabela { width: 100%; border-collapse: collapse; font-size: 13px; color: var(--tms-text-strong);
      th { text-align: left; padding: 10px 12px; background: var(--tms-surface-alt); color: var(--tms-text-label); font-size: 12px; text-transform: uppercase; }
      td { padding: 8px 12px; border-top: 1px solid var(--tms-border); vertical-align: top; }
      tr.inativo { opacity: .55; } }
    .endereco { max-width: 340px; color: var(--tms-text-secondary); }
    .tag { margin-left: 6px; font-size: 10px; padding: 1px 6px; border-radius: 4px; background: var(--tms-surface-alt); border: 1px solid var(--tms-border); }
    .prec { font-size: 11px; font-weight: 700; padding: 2px 8px; border-radius: 10px; background: rgba(21,128,61,.12); color: #15803d; &.aprox { background: rgba(180,83,9,.12); color: #b45309; } }
    .acoes-linha { white-space: nowrap; text-align: right; }
    .vazio { text-align: center; color: var(--tms-text-secondary); padding: 24px; }
    @media (max-width: 720px) { .grade, .grade.tres { grid-template-columns: 1fr; } }
  `]
})
export class LocaisConhecidosComponent implements OnInit {
  locais = signal<LocalConhecido[]>([]);
  form = signal<Formulario | null>(null);
  salvando = signal(false);
  sincronizando = signal(false);
  mensagemSync = signal('');
  editandoOrigem = signal('');

  buscaMapa = '';
  sugestoes = signal<EnderecoSugestao[]>([]);
  buscando = signal(false);
  buscou = signal(false);

  constructor(
    private svc: LocalConhecidoService,
    private geo: GeoService,
    private confirm: ConfirmService,
    private snack: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.carregar();
  }

  rotuloTipo(t: string): string { return ROTULO_TIPO[t] ?? t; }
  rotuloOrigem(o: string): string { return ROTULO_ORIGEM[o] ?? o; }

  carregar(): void {
    this.svc.listar().subscribe({
      next: l => this.locais.set(l),
      error: () => this.snack.open('Não foi possível carregar os locais.', 'Fechar', { duration: 4000 })
    });
  }

  novo(): void {
    this.form.set({ ...VAZIO });
    this.editandoOrigem.set('');
    this.limparBusca();
  }

  editar(l: LocalConhecido): void {
    this.form.set({
      id: l.id, nome: l.nome, apelidos: l.apelidos ?? '', tipo: l.tipo, municipio: l.municipio ?? '', endereco: l.endereco ?? '',
      latitude: String(l.latitude), longitude: String(l.longitude), precisao: l.precisao ?? 'EXATA', ativo: l.ativo
    });
    this.editandoOrigem.set(l.origem);
    this.limparBusca(l.municipio ? `${l.municipio}, Brasil` : '');
  }

  cancelar(): void {
    this.form.set(null);
  }

  private limparBusca(inicial = ''): void {
    this.buscaMapa = inicial;
    this.sugestoes.set([]);
    this.buscou.set(false);
  }

  private numero(v: string): number | null {
    const t = (v ?? '').toString().trim().replace(',', '.');
    if (!t) return null;
    const n = Number(t);
    return Number.isFinite(n) ? n : NaN;
  }

  /** Aviso ao lado dos campos (o servidor confere de novo): par completo e dentro do Brasil. */
  erroCoordenadas(f: Formulario): string {
    const lat = this.numero(f.latitude);
    const lon = this.numero(f.longitude);
    if (lat === null && lon === null) return '';
    if (lat === null || lon === null) return 'Informe a latitude e a longitude.';
    if (Number.isNaN(lat) || Number.isNaN(lon)) return 'Use números, como -22.905600 e -47.060800.';
    if (lat < -34 || lat > 6 || lon < -74.5 || lon > -34) return 'Fora do Brasil. Confira a latitude e a longitude (no Brasil, a longitude é sempre negativa).';
    return '';
  }

  linkMapa(f: Formulario): string {
    const lat = this.numero(f.latitude);
    const lon = this.numero(f.longitude);
    return lat !== null && lon !== null && !Number.isNaN(lat) && !Number.isNaN(lon) && !this.erroCoordenadas(f)
      ? `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=17/${lat}/${lon}` : '';
  }

  buscarNoMapa(): void {
    const q = this.buscaMapa.trim();
    if (q.length < 3) return;
    this.buscando.set(true);
    this.buscou.set(false);
    // Só endereços do mapa (os locais conhecidos já estão na tabela abaixo).
    this.geo.buscarEnderecos(q).subscribe({
      next: l => { this.sugestoes.set(l.filter(s => s.origem !== 'LOCAL_CONHECIDO')); this.buscando.set(false); this.buscou.set(true); },
      error: () => { this.sugestoes.set([]); this.buscando.set(false); this.buscou.set(true); }
    });
  }

  usar(s: EnderecoSugestao): void {
    const f = this.form();
    if (!f) return;
    f.latitude = s.latitude.toFixed(6);
    f.longitude = s.longitude.toFixed(6);
    f.precisao = 'RUA';
    this.sugestoes.set([]);
  }

  salvar(): void {
    const f = this.form();
    if (!f) return;
    if (!f.nome.trim()) { this.snack.open('Informe o nome do local.', 'Fechar', { duration: 4000 }); return; }
    const lat = this.numero(f.latitude);
    const lon = this.numero(f.longitude);
    if (lat === null || lon === null || Number.isNaN(lat) || Number.isNaN(lon)) {
      this.snack.open('Informe a latitude e a longitude.', 'Fechar', { duration: 4000 });
      return;
    }
    const corpo: LocalConhecidoRequest = {
      nome: f.nome.trim(), apelidos: f.apelidos.trim() || null, tipo: f.tipo, municipio: f.municipio.trim() || null,
      endereco: f.endereco.trim() || null, latitude: lat, longitude: lon, precisao: f.precisao, ativo: f.ativo
    };
    this.salvando.set(true);
    const req = f.id ? this.svc.atualizar(f.id, corpo) : this.svc.criar(corpo);
    req.subscribe({
      next: () => {
        this.salvando.set(false);
        this.form.set(null);
        this.snack.open('Local salvo com sucesso!', 'Fechar', { duration: 3000 });
        this.carregar();
      },
      error: err => {
        this.salvando.set(false);
        this.snack.open(err.error?.erro || 'Não foi possível salvar o local.', 'Fechar', { duration: 5000 });
      }
    });
  }

  async excluir(l: LocalConhecido): Promise<void> {
    const ok = await this.confirm.ask({
      titulo: 'Excluir local',
      mensagem: `Excluir "${l.nome}" da busca de endereços? Viagens já cadastradas não são afetadas.`,
      textoConfirmar: 'Excluir', perigo: true
    });
    if (!ok) return;
    this.svc.excluir(l.id).subscribe({
      next: () => { this.snack.open('Local excluído.', 'Fechar', { duration: 3000 }); this.carregar(); },
      error: err => this.snack.open(err.error?.erro || 'Não foi possível excluir.', 'Fechar', { duration: 5000 })
    });
  }

  sincronizar(): void {
    this.sincronizando.set(true);
    this.mensagemSync.set('');
    this.svc.sincronizar().subscribe({
      next: r => { this.sincronizando.set(false); this.mensagemSync.set(r.mensagem); this.carregar(); },
      error: () => { this.sincronizando.set(false); this.mensagemSync.set('Não foi possível sincronizar agora.'); }
    });
  }
}
