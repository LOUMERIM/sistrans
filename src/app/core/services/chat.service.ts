import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environment/environment';
import { ConversaChat, MensagemChat } from '../models/chat.model';

/**
 * Chat da viagem (admin <-> motorista).
 *
 * A atualização é por polling — os componentes reconsultam periodicamente.
 * Não há WebSocket: mantém a stack igual ao resto do sistema (REST + JWT).
 */
@Injectable({ providedIn: 'root' })
export class ChatService {
    private url = `${environment.apiUrl}/chat`;

    constructor(private http: HttpClient) {}

    /** ADMIN — viagens ativas com motorista atribuído. */
    listarConversas(): Observable<ConversaChat[]> {
        return this.http.get<ConversaChat[]>(`${this.url}/conversas`);
    }

    /** ADMIN — total de mensagens de motoristas ainda não lidas (badge do menu). */
    contarNaoLidasAdmin(): Observable<number> {
        return this.http.get<number>(`${this.url}/nao-lidas/count`);
    }

    /** MOTORISTA — viagens ativas do motorista logado. */
    listarMinhasConversas(): Observable<ConversaChat[]> {
        return this.http.get<ConversaChat[]>(`${this.url}/minhas-conversas`);
    }

    /** MOTORISTA — total de mensagens do admin ainda não lidas. */
    contarNaoLidasMotorista(): Observable<number> {
        return this.http.get<number>(`${this.url}/minhas-conversas/nao-lidas/count`);
    }

    /**
     * Detalhe da conversa aberta — traz o telefone do motorista, que por
     * minimização não vem na listagem.
     */
    buscarConversa(tarefaId: number): Observable<ConversaChat> {
        return this.http.get<ConversaChat>(`${this.url}/tarefas/${tarefaId}/conversa`);
    }

    /** Histórico da conversa. Abrir marca como lidas as mensagens do outro lado. */
    listarMensagens(tarefaId: number): Observable<MensagemChat[]> {
        return this.http.get<MensagemChat[]>(`${this.url}/tarefas/${tarefaId}/mensagens`);
    }

    enviar(tarefaId: number, conteudo: string): Observable<MensagemChat> {
        return this.http.post<MensagemChat>(`${this.url}/tarefas/${tarefaId}/mensagens`, { conteudo });
    }

    /** ADMIN — tarja uma mensagem com dado sensível/de terceiro. Irreversível. */
    redigir(mensagemId: number): Observable<MensagemChat> {
        return this.http.patch<MensagemChat>(`${this.url}/mensagens/${mensagemId}/redigir`, {});
    }
}