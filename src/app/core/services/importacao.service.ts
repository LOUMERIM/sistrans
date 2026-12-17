import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environment/environment';
import { LinhaPlanilha } from '../importacao/planilha';

export type TipoImportacao = 'veiculos' | 'motoristas' | 'manutencoes' | 'combustivel';

export interface ResultadoImportacao {
  tipo: string;
  total: number;
  importados: number;
  erros: { linha: number; mensagem: string }[];
}

@Injectable({ providedIn: 'root' })
export class ImportacaoService {
  private url = `${environment.apiUrl}/importacao`;
  constructor(private http: HttpClient) {}

  importar(tipo: TipoImportacao, linhas: LinhaPlanilha[]): Observable<ResultadoImportacao> {
    return this.http.post<ResultadoImportacao>(`${this.url}/${tipo}`, { linhas });
  }
}
