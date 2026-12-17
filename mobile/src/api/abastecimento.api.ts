// ---------------------------------------------------------------------
//  Abastecimento (recibo de combustível). Endpoint real do backend:
//    GET  /api/gastos/consumo/eu   → Abastecimento[]
//    POST /api/gastos/consumo/eu   → Abastecimento  (multipart/form-data)
//  Não é /api/externo/** — o motorista reaproveita o mesmo par admin/eu já
//  usado por manutenção (GastoManutencaoController), ver GastoConsumoController.
// ---------------------------------------------------------------------
import { api } from './client';
import { Abastecimento } from '../types/api';

export interface NovoAbastecimento {
  tipoCombustivel: string;
  litrosKwh: number;
  valorUnitario: number;
  latitude: number;
  longitude: number;
  tarefaId?: number | null;
  fotoUri?: string | null; // uri local (expo-image-picker/manipulator), opcional
  fotoTipo?: string; // ex: 'image/jpeg'
}

export async function listarMeusAbastecimentos(): Promise<Abastecimento[]> {
  const { data } = await api.get<Abastecimento[]>('/gastos/consumo/eu');
  return data;
}

export async function registrarAbastecimento(input: NovoAbastecimento): Promise<Abastecimento> {
  const form = new FormData();
  form.append('tipoCombustivel', input.tipoCombustivel);
  form.append('litrosKwh', String(input.litrosKwh));
  form.append('valorUnitario', String(input.valorUnitario));
  form.append('latitude', String(input.latitude));
  form.append('longitude', String(input.longitude));
  if (input.tarefaId != null) form.append('tarefaId', String(input.tarefaId));
  if (input.fotoUri) {
    form.append('recibo', {
      uri: input.fotoUri,
      name: 'recibo.jpg',
      type: input.fotoTipo || 'image/jpeg',
    } as any);
  }

  const { data } = await api.post<Abastecimento>('/gastos/consumo/eu', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
}
