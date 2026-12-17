import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { usuario } from '../models/usuario.model';
import { environment } from '../../../environment/environment';

@Injectable({ providedIn: 'root' })
export class UsuarioService {
    private url = `${environment.apiUrl}/usuarios`;

    constructor(private http: HttpClient) {}

    listar(): Observable<usuario[]> {
        return this.http.get<usuario[]>(this.url);
    }

    criar(dados: { login: string; senha: string; nome: string; role: string }): Observable<usuario> {
        return this.http.post<usuario>(this.url, dados);
    }

    atualizar(id: number, dados: { nome: string; role: string }): Observable<usuario> {
        return this.http.put<usuario>(`${this.url}/${id}`, dados);
    }

    redefinirSenha(id: number, senha: string): Observable<void> {
        return this.http.patch<void>(`${this.url}/${id}/senha`, { senha });
    }

    ativar(id: number): Observable<usuario> {
        return this.http.patch<usuario>(`${this.url}/${id}/ativar`, {});
    }

    desativar(id: number): Observable<usuario> {
        return this.http.patch<usuario>(`${this.url}/${id}/desativar`, {});
    }

    deletar(id: number): Observable<void> {
        return this.http.delete<void>(`${this.url}/${id}`);
    }
}