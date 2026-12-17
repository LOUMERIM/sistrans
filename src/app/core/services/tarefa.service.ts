import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Tarefa, StatusTarefa } from '../models/tarefa.model';
import { environment } from '../../../environment/environment';

@Injectable({ providedIn: 'root' })
export class TarefaService {
  private url = `${environment.apiUrl}/tarefas`;
  constructor(private http: HttpClient) {}

  listar(status?: StatusTarefa, veiculoId?: number): Observable<Tarefa[]> {
    let params = new HttpParams();
    if (status)    params = params.set('status', status);
    if (veiculoId) params = params.set('veiculoId', veiculoId);
    return this.http.get<Tarefa[]>(this.url, { params });
  }

  listarMinhas(): Observable<Tarefa[]> {
    return this.http.get<Tarefa[]>(`${this.url}/minhas`);
  }

  buscarPorId(id: number): Observable<Tarefa> {
    return this.http.get<Tarefa>(`${this.url}/${id}`);
  }

  criar(body: Partial<Tarefa> & { motoristaId?: number; veiculoId?: number; dataAgendada?: string; solicitacaoId?: number }): Observable<Tarefa> {
    return this.http.post<Tarefa>(this.url, body);
  }

  iniciar(id: number): Observable<Tarefa> {
    return this.http.patch<Tarefa>(`${this.url}/${id}/iniciar`, {});
  }

  /** Conclui tarefa com KM automático — motorista informa kmFinalOdometro. */
  concluir(id: number, kmFinalOdometro: number): Observable<Tarefa> {
    return this.http.patch<Tarefa>(`${this.url}/${id}/concluir`, { kmFinalOdometro });
  }

  cancelar(id: number, motivo: string): Observable<Tarefa> {
    return this.http.patch<Tarefa>(`${this.url}/${id}/cancelar`, { motivo });
  }
  atribuirMotorista(tarefaId: number, motoristaId: number): Observable<Tarefa> {
    return this.http.patch<Tarefa>(`${this.url}/${tarefaId}/motorista?motoristaId=${motoristaId}`, {});
  }
  removerMotorista(tarefaId: number): Observable<Tarefa> {
    return this.http.delete<Tarefa>(`${this.url}/${tarefaId}/motorista`);
  }
  atribuirVeiculo(tarefaId: number, veiculoId: number): Observable<Tarefa> {
    return this.http.patch<Tarefa>(`${this.url}/${tarefaId}/veiculo?veiculoId=${veiculoId}`, {});
  }
  removerVeiculo(tarefaId: number): Observable<Tarefa> {
    return this.http.delete<Tarefa>(`${this.url}/${tarefaId}/veiculo`);
  }

  /** Atualiza origem/destino/tipo/data de tarefa existente (edição de solicitação). */
  atualizarDados(tarefaId: number, body: { descricaoOrigem?: string; descricaoDestino?: string; tipoUso?: string; dataAgendada?: string }): Observable<Tarefa> {
    return this.http.patch<Tarefa>(`${this.url}/${tarefaId}/atualizar-dados`, body);
  }
}