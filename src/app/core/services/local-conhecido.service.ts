import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environment/environment';

export type TipoLocalConhecido = 'ZONA' | 'POSTO' | 'ORGAO' | 'OUTRO';
export type PrecisaoLocal = 'EXATA' | 'RUA' | 'CIDADE';

export interface LocalConhecido {
  id: number;
  chave: string;
  nome: string;
  apelidos: string | null;
  tipo: TipoLocalConhecido;
  municipio: string | null;
  endereco: string | null;
  latitude: number;
  longitude: number;
  precisao: PrecisaoLocal | null;
  origem: 'SEED' | 'AGENDAMENTO' | 'MANUAL';
  ativo: boolean;
  atualizadoEm: string;
}

export interface LocalConhecidoRequest {
  nome: string;
  apelidos: string | null;
  tipo: TipoLocalConhecido;
  municipio: string | null;
  endereco: string | null;
  latitude: number;
  longitude: number;
  precisao: PrecisaoLocal;
  ativo: boolean;
}

export interface ResultadoSincronizacao {
  executada: boolean;
  mensagem: string;
}

/** Cadastro dos locais que o autocomplete de endereço precisa achar sempre (unidades, postos, sede...). */
@Injectable({ providedIn: 'root' })
export class LocalConhecidoService {
  private url = `${environment.apiUrl}/geo/locais-conhecidos`;
  constructor(private http: HttpClient) {}

  listar(): Observable<LocalConhecido[]> {
    return this.http.get<LocalConhecido[]>(`${this.url}/todos`);
  }
  criar(body: LocalConhecidoRequest): Observable<LocalConhecido> {
    return this.http.post<LocalConhecido>(this.url, body);
  }
  atualizar(id: number, body: LocalConhecidoRequest): Observable<LocalConhecido> {
    return this.http.put<LocalConhecido>(`${this.url}/${id}`, body);
  }
  excluir(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
  sincronizar(): Observable<ResultadoSincronizacao> {
    return this.http.post<ResultadoSincronizacao>(`${this.url}/sincronizar`, {});
  }
}
