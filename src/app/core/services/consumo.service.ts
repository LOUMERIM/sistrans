import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { GastoConsumo, GastoConsumoRequest } from '../models/consumo.model';
import { environment } from '../../../environment/environment';

@Injectable({ providedIn: 'root' })
export class ConsumoService {
  private url = `${environment.apiUrl}/gastos/consumo`;
  constructor(private http: HttpClient) {}

  listar(veiculoId?: number, tarefaId?: number): Observable<GastoConsumo[]> {
    let params = new HttpParams();
    if (veiculoId) params = params.set('veiculoId', veiculoId);
    if (tarefaId) params = params.set('tarefaId', tarefaId);
    return this.http.get<GastoConsumo[]>(this.url, { params });
  }

  buscarPorId(id: number): Observable<GastoConsumo> {
    return this.http.get<GastoConsumo>(`${this.url}/${id}`);
  }

  /** recibo é opcional — mesmo mecanismo de retenção de 90 dias do fluxo do motorista. */
  registrar(veiculoId: number, body: GastoConsumoRequest, tarefaId?: number, recibo?: File | null): Observable<GastoConsumo> {
    let params = new HttpParams().set('veiculoId', veiculoId);
    if (tarefaId) params = params.set('tarefaId', tarefaId);

    const form = new FormData();
    form.append('tipoCombustivel', body.tipoCombustivel);
    form.append('litrosKwh', String(body.litrosKwh));
    if (body.valorUnitario != null) form.append('valorUnitario', String(body.valorUnitario));
    if (body.valorTotal != null) form.append('valorTotal', String(body.valorTotal));
    if (body.postoLocal) form.append('postoLocal', body.postoLocal);
    if (body.dataAbastecimento) form.append('dataAbastecimento', body.dataAbastecimento);
    if (recibo) form.append('recibo', recibo);

    return this.http.post<GastoConsumo>(this.url, form, { params });
  }

  deletar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
