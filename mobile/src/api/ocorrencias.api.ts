// ---------------------------------------------------------------------
//  Ocorrências/incidentes do motorista. Endpoints reais (namespace
//  /api/externo — dedicado ao app mobile, ver ExternoOcorrenciasController):
//    GET  /api/externo/ocorrencias/minhas   → Ocorrencia[]
//    POST /api/externo/ocorrencias          → Ocorrencia  (corpo: OcorrenciaRequest)
// ---------------------------------------------------------------------
import { api } from './client';
import { Ocorrencia, OcorrenciaRequest } from '../types/api';

export async function listarMinhasOcorrencias(): Promise<Ocorrencia[]> {
  const { data } = await api.get<Ocorrencia[]>('/externo/ocorrencias/minhas');
  return data;
}

export async function criarOcorrencia(body: OcorrenciaRequest): Promise<Ocorrencia> {
  const { data } = await api.post<Ocorrencia>('/externo/ocorrencias', body);
  return data;
}
