import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Veiculo, StatusVeiculo } from '../models/veiculo.model';
import { environment } from '../../../environment/environment';

@Injectable({ providedIn: 'root' })
export class VeiculoService {
  private url = `${environment.apiUrl}/veiculos`;
  constructor(private http: HttpClient) {}

  listar(status?: StatusVeiculo): Observable<Veiculo[]> {
    const params = status ? new HttpParams().set('status', status) : {};
    return this.http.get<Veiculo[]>(this.url, { params });
  }
  buscarPorId(id: number): Observable<Veiculo> {
    return this.http.get<Veiculo>(`${this.url}/${id}`);
  }
  criar(body: Partial<Veiculo>): Observable<Veiculo> {
    return this.http.post<Veiculo>(this.url, body);
  }
  atualizar(id: number, body: Partial<Veiculo>): Observable<Veiculo> {
    return this.http.put<Veiculo>(`${this.url}/${id}`, body);
  }
  deletar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
  enviarParaManutencao(id: number): Observable<Veiculo> {
    return this.http.patch<Veiculo>(`${this.url}/${id}/manutencao`, {});
  }
  marcarDisponivel(id: number): Observable<Veiculo> {
    return this.http.patch<Veiculo>(`${this.url}/${id}/disponivel`, {});
  }
}