import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environment/environment';
import { GastoConsumo } from '../models/gasto-consumo.model';

@Injectable({ providedIn: 'root' })
export class GastoConsumoService {
    private url = `${environment.apiUrl}/gastos/consumo`;
    constructor(private http: HttpClient) {}

    // Só os abastecimentos que têm ou já tiveram recibo (aba admin "Recibo de Combustível").
    listarComRecibo(): Observable<GastoConsumo[]> {
        return this.http.get<GastoConsumo[]>(`${this.url}/recibos`);
    }

    // Blob (não URL direta): o download exige o header Authorization com o JWT,
    // que um <a href> simples não envia — ver documentos.component.ts#abrirRecibo.
    baixarRecibo(id: number): Observable<Blob> {
        return this.http.get(`${this.url}/${id}/recibo`, { responseType: 'blob' });
    }
}
