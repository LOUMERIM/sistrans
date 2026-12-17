// ---------------------------------------------------------------------
//  Chat da viagem (motorista <-> setor de transporte). Endpoints reais
//  (namespace /api/externo — dedicado ao app mobile, ver ExternoChatController):
//    GET  /api/externo/chat/minhas-conversas              → Conversa[]
//    GET  /api/externo/chat/minhas-conversas/nao-lidas/count → number (badge da aba Chat)
//    GET  /api/externo/chat/tarefas/{id}/mensagens        → MensagemChat[]  (marca lidas)
//    POST /api/externo/chat/tarefas/{id}/mensagens        → MensagemChat    (envia)
// ---------------------------------------------------------------------
import { api } from './client';
import { Conversa, MensagemChat } from '../types/api';

export async function listarMinhasConversas(): Promise<Conversa[]> {
  const { data } = await api.get<Conversa[]>('/externo/chat/minhas-conversas');
  return data;
}

/** Total de mensagens do setor de transporte ainda não lidas — badge da aba "Chat". */
export async function contarNaoLidas(): Promise<number> {
  const { data } = await api.get<number>('/externo/chat/minhas-conversas/nao-lidas/count');
  return data;
}

export async function listarMensagens(tarefaId: number): Promise<MensagemChat[]> {
  const { data } = await api.get<MensagemChat[]>(`/externo/chat/tarefas/${tarefaId}/mensagens`);
  return data;
}

export async function enviarMensagem(
  tarefaId: number,
  conteudo: string,
): Promise<MensagemChat> {
  const { data } = await api.post<MensagemChat>(
    `/externo/chat/tarefas/${tarefaId}/mensagens`,
    { conteudo },
  );
  return data;
}
