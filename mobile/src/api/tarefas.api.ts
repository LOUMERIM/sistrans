// ---------------------------------------------------------------------
//  Viagens (tarefas) do motorista logado. Endpoints reais do backend
//  (namespace /api/externo — dedicado ao app mobile, ver ExternoTarefasController):
//    GET   /api/externo/tarefas/minhas          → Tarefa[]
//    GET   /api/externo/tarefas/{id}            → Tarefa
//    PATCH /api/externo/tarefas/{id}/iniciar    → Tarefa
//    PATCH /api/externo/tarefas/{id}/concluir   → Tarefa  (body: ConcluirTarefaRequest)
// ---------------------------------------------------------------------
import { api } from './client';
import { Tarefa, ConcluirTarefaRequest } from '../types/api';

export async function listarMinhasViagens(): Promise<Tarefa[]> {
  const { data } = await api.get<Tarefa[]>('/externo/tarefas/minhas');
  return data;
}

export async function buscarViagem(id: number): Promise<Tarefa> {
  const { data } = await api.get<Tarefa>(`/externo/tarefas/${id}`);
  return data;
}

export async function iniciarViagem(id: number): Promise<Tarefa> {
  const { data } = await api.patch<Tarefa>(`/externo/tarefas/${id}/iniciar`);
  return data;
}

export async function concluirViagem(
  id: number,
  body: ConcluirTarefaRequest,
): Promise<Tarefa> {
  const { data } = await api.patch<Tarefa>(`/externo/tarefas/${id}/concluir`, body);
  return data;
}
