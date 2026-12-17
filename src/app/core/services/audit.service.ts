import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environment/environment';
import { AuditLog } from '../models/audit.model';

@Injectable({ providedIn: 'root' })
export class AuditService {
    private url = `${environment.apiUrl}/audit`;
    constructor(private http: HttpClient) {}

    listar(filtro?: { entidade?: string; usuario?: string; acao?: string }): Observable<AuditLog[]> {
        let params = new HttpParams();
        if (filtro?.entidade) params = params.set('entidade', filtro.entidade);
        else if (filtro?.usuario) params = params.set('usuario', filtro.usuario);
        else if (filtro?.acao) params = params.set('acao', filtro.acao);
        return this.http.get<AuditLog[]>(this.url, { params });
    }
}
