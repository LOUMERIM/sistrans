import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environment/environment';
import { OcorrenciaIncidente, OcorrenciaIncidenteRequest } from '../models/ocorrencia.model';

@Injectable({ providedIn: 'root' })
export class OcorrenciaService {
    private url = `${environment.apiUrl}/ocorrencias`;
    constructor(private http: HttpClient) {}

    criar(body: OcorrenciaIncidenteRequest): Observable<OcorrenciaIncidente> {
        return this.http.post<OcorrenciaIncidente>(this.url, body);
    }
    listarMinhas(): Observable<OcorrenciaIncidente[]> {
        return this.http.get<OcorrenciaIncidente[]>(`${this.url}/minhas`);
    }
    listar(): Observable<OcorrenciaIncidente[]> {
        return this.http.get<OcorrenciaIncidente[]>(this.url);
    }
    contarRegistradas(): Observable<number> {
        return this.http.get<number>(`${this.url}/registradas/count`);
    }
    atualizar(id: number, body: { status?: string; comentarioAdmin?: string }): Observable<OcorrenciaIncidente> {
        return this.http.patch<OcorrenciaIncidente>(`${this.url}/${id}`, body);
    }
}
