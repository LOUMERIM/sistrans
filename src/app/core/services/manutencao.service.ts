import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Manutencao } from '../models/manutencao.model';
import { environment } from '../../../environment/environment';

@Injectable({ providedIn: 'root' })
export class ManutencaoService {
  private url = `${environment.apiUrl}/gastos/manutencao`;
  constructor(private http: HttpClient) {}

  // ---- Fluxo admin (veiculoId explícito) ----
  listar(veiculoId?: number): Observable<Manutencao[]> {
    const params = veiculoId ? new HttpParams().set('veiculoId', veiculoId) : {};
    return this.http.get<Manutencao[]>(this.url, { params });
  }
  buscarPorId(id: number): Observable<Manutencao> {
    return this.http.get<Manutencao>(`${this.url}/${id}`);
  }
  registrar(veiculoId: number, body: Partial<Manutencao>): Observable<Manutencao> {
    const params = new HttpParams().set('veiculoId', veiculoId);
    return this.http.post<Manutencao>(this.url, body, { params });
  }
  deletar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  // ---- Fluxo motorista (próprio veículo) ----
  /** Lista as manutenções do veículo atualmente atrelado ao motorista logado. */
  listarMinhas(): Observable<Manutencao[]> {
    return this.http.get<Manutencao[]>(`${this.url}/eu`);
  }
  /** Motorista registra uma manutenção para o próprio veículo. */
  registrarMinha(body: Partial<Manutencao>): Observable<Manutencao> {
    return this.http.post<Manutencao>(`${this.url}/eu`, body);
  }
}