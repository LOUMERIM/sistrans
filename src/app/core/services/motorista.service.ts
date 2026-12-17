import {Injectable} from '@angular/core';
import {HttpClient, HttpParams} from '@angular/common/http';
import {Observable} from 'rxjs';
import {Motorista, StatusMotorista} from '../models/motorista.model';
import {environment} from '../../../environment/environment';

@Injectable({ providedIn: 'root' })
export class MotoristaService {
    private url = `${environment.apiUrl}/motoristas`;
    constructor(private http: HttpClient) {}

    listar(status?: StatusMotorista): Observable<Motorista[]> {
        const params = status ? new HttpParams().set('status', status) : {};
        return this.http.get<Motorista[]>(this.url, { params });
    }
    listarDisponiveis(): Observable<Motorista[]> {
        return this.http.get<Motorista[]>(`${this.url}/disponiveis`);
    }
    listarContratosVigentes(): Observable<Motorista[]> {
        return this.http.get<Motorista[]>(`${this.url}/contratos/vigentes`);
    }
    listarContratosVencidos(): Observable<Motorista[]> {
        return this.http.get<Motorista[]>(`${this.url}/contratos/vencidos`);
    }
    buscarPorId(id: number): Observable<Motorista> {
        return this.http.get<Motorista>(`${this.url}/${id}`);
    }
    criar(body: Partial<Motorista>): Observable<Motorista> {
        return this.http.post<Motorista>(this.url, body);
    }
    atualizar(id: number, body: Partial<Motorista>): Observable<Motorista> {
        return this.http.put<Motorista>(`${this.url}/${id}`, body);
    }
    definirSenha(id: number, senha: string): Observable<void> {
        return this.http.patch<void>(`${this.url}/${id}/senha`, { senha });
    }
    inativar(id: number): Observable<Motorista> {
        return this.http.patch<Motorista>(`${this.url}/${id}/inativar`, {});
    }
    ativar(id: number): Observable<Motorista> {
        return this.http.patch<Motorista>(`${this.url}/${id}/ativar`, {});
    }
    deletar(id: number): Observable<void> {
        return this.http.delete<void>(`${this.url}/${id}`);
    }
        atrelarVeiculo(motoristaId: number, veiculoId: number): Observable<Motorista> {
        return this.http.patch<Motorista>(`${this.url}/${motoristaId}/veiculo?veiculoId=${veiculoId}`, {});
    }
    desatrelarVeiculo(motoristaId: number): Observable<Motorista> {
        return this.http.delete<Motorista>(`${this.url}/${motoristaId}/veiculo`);
    }
}