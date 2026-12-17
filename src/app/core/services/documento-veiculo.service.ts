import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environment/environment';
import { DocumentoVeiculo, DocumentoVeiculoRequest } from '../models/documento-veiculo.model';

@Injectable({ providedIn: 'root' })
export class DocumentoVeiculoService {
    private url = `${environment.apiUrl}/documentos-veiculo`;
    constructor(private http: HttpClient) {}

    listar(): Observable<DocumentoVeiculo[]> {
        return this.http.get<DocumentoVeiculo[]>(this.url);
    }
    listarVencendo(dias = 30): Observable<DocumentoVeiculo[]> {
        return this.http.get<DocumentoVeiculo[]>(`${this.url}/vencendo`, { params: { dias } as any });
    }
    criar(body: DocumentoVeiculoRequest): Observable<DocumentoVeiculo> {
        return this.http.post<DocumentoVeiculo>(this.url, body);
    }
    atualizar(id: number, body: DocumentoVeiculoRequest): Observable<DocumentoVeiculo> {
        return this.http.put<DocumentoVeiculo>(`${this.url}/${id}`, body);
    }
    deletar(id: number): Observable<void> {
        return this.http.delete<void>(`${this.url}/${id}`);
    }
}
