import { Injectable, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, catchError, map, of } from 'rxjs';
import { environment } from '../../../environment/environment';

/**
 * Sugestão de endereço vinda do backend, com coordenadas.
 * `origem`: LOCAL_CONHECIDO (unidade, posto, sede… cadastrados) ou ENDERECO (mapa público).
 * `descricao` é o texto que vira origem/destino; `rotulo` e `detalhe` são o que a lista mostra.
 */
export interface EnderecoSugestao {
    descricao: string;
    latitude: number;
    longitude: number;
    origem?: 'LOCAL_CONHECIDO' | 'ENDERECO';
    rotulo?: string;
    detalhe?: string;
}

/** Resultado do cálculo de rota (OSRM). Campos nulos quando não foi possível calcular. */
export interface Rota {
    kmEsperada: number | null;
    etaMinutos: number | null;
}

/**
 * Geolocalização via backend (OSRM + Nominatim / OpenStreetMap), sem chave de API.
 * Substitui a antiga integração com o Google Maps.
 */
@Injectable({ providedIn: 'root' })
export class GeoService {
    private url = `${environment.apiUrl}/geo`;

    constructor(private http: HttpClient) {}

    /** Aviso para mostrar ao lado do campo quando o mapa público não respondeu (vazio = tudo certo). */
    readonly aviso = signal('');

    /** Autocomplete: busca endereços por texto livre. */
    buscarEnderecos(q: string): Observable<EnderecoSugestao[]> {
        const params = new HttpParams().set('q', q);
        return this.http.get<EnderecoSugestao[]>(`${this.url}/enderecos`, { params });
    }

    /**
     * Sugestões para o autocomplete: com o campo vazio ou quase, a lista de locais conhecidos (unidades, postos, sede);
     * a partir de 3 letras, os locais que combinam e os endereços do mapa, com Brasil na frente. Nunca falha.
     */
    sugerir(q: string): Observable<EnderecoSugestao[]> {
        const params = new HttpParams().set('q', (q ?? '').trim());
        return this.http.get<EnderecoSugestao[]>(`${this.url}/enderecos`, { params, observe: 'response' }).pipe(
            map(resp => {
                this.aviso.set(resp.headers.get('X-Geo-Aviso')
                    ? 'A busca de endereços no mapa está indisponível agora; os locais conhecidos continuam na lista.' : '');
                return resp.body ?? [];
            }),
            catchError(() => {
                this.aviso.set('Não foi possível buscar endereços agora. Tente de novo em instantes.');
                return of([] as EnderecoSugestao[]);
            })
        );
    }

    /** Calcula KM esperada e ETA entre dois endereços já geocodificados. */
    calcularRota(origem: EnderecoSugestao, destino: EnderecoSugestao): Observable<Rota> {
        const params = new HttpParams()
            .set('origemLat', origem.latitude)
            .set('origemLon', origem.longitude)
            .set('destinoLat', destino.latitude)
            .set('destinoLon', destino.longitude);
        return this.http.get<Rota>(`${this.url}/rota`, { params });
    }
}
