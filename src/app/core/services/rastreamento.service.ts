import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environment/environment';
import { Posicao } from '../models/rastreamento.model';

/** Consome os endpoints de rastreamento por viagem (apoiados no Traccar). */
@Injectable({ providedIn: 'root' })
export class RastreamentoService {
    private url = `${environment.apiUrl}/rastreamento`;

    constructor(private http: HttpClient) {}

    /** Posição atual (ao vivo). Pode vir vazia (204 → null) se ainda não há sinal. */
    posicaoAtual(tarefaId: number): Observable<Posicao | null> {
        return this.http.get<Posicao | null>(`${this.url}/viagem/${tarefaId}/atual`);
    }

    /** Rota da viagem (ao vivo se em andamento; do banco se concluída). */
    rota(tarefaId: number): Observable<Posicao[]> {
        return this.http.get<Posicao[]>(`${this.url}/viagem/${tarefaId}/rota`);
    }

    /** Associa/registra o device de rastreamento de um motorista (uniqueId do Traccar). */
    associarDevice(motoristaId: number, uniqueId: string): Observable<void> {
        return this.http.put<void>(`${this.url}/motorista/${motoristaId}/device`, { uniqueId });
    }
}
