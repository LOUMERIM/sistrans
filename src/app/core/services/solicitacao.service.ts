import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environment/environment';
import {
    SolicitacaoViagem,
    SolicitacaoViagemRequest,
    StatusSolicitacao
} from '../models/solicitacao.model';

@Injectable({ providedIn: 'root' })
export class SolicitacaoService {
    private url = `${environment.apiUrl}/solicitacoes`;
    constructor(private http: HttpClient) {}

    criar(body: SolicitacaoViagemRequest): Observable<SolicitacaoViagem> {
        return this.http.post<SolicitacaoViagem>(this.url, body);
    }

    listarMinhas(): Observable<SolicitacaoViagem[]> {
        return this.http.get<SolicitacaoViagem[]>(`${this.url}/minhas`);
    }

    listar(status?: StatusSolicitacao): Observable<SolicitacaoViagem[]> {
        let params = new HttpParams();
        if (status) params = params.set('status', status);
        return this.http.get<SolicitacaoViagem[]>(this.url, { params });
    }

    contarPendentes(): Observable<number> {
        return this.http.get<number>(`${this.url}/pendentes/count`);
    }

    contarConcluidas(): Observable<number> {
        return this.http.get<number>(`${this.url}/concluidas/count`);
    }

    buscarPorId(id: number): Observable<SolicitacaoViagem> {
        return this.http.get<SolicitacaoViagem>(`${this.url}/${id}`);
    }

    aceitar(id: number): Observable<SolicitacaoViagem> {
        return this.http.patch<SolicitacaoViagem>(`${this.url}/${id}/aceitar`, {});
    }

    recusar(id: number, comentario: string): Observable<SolicitacaoViagem> {
        return this.http.patch<SolicitacaoViagem>(`${this.url}/${id}/recusar`, { comentario });
    }

    editar(id: number, body: SolicitacaoViagemRequest): Observable<SolicitacaoViagem> {
        return this.http.put<SolicitacaoViagem>(`${this.url}/${id}/editar`, body);
    }

    aceitarEdicao(id: number): Observable<SolicitacaoViagem> {
        return this.http.patch<SolicitacaoViagem>(`${this.url}/${id}/aceitar-edicao`, {});
    }

    /** Vincula uma viagem recém-criada a uma solicitação aceita. */
    vincularTarefa(solicitacaoId: number, tarefaId: number): Observable<SolicitacaoViagem> {
        return this.http.patch<SolicitacaoViagem>(`${this.url}/${solicitacaoId}/vincular-tarefa/${tarefaId}`, {});
    }
}