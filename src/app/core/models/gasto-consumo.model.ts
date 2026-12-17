export interface GastoConsumo {
  id: number;
  veiculoId: number;
  placaVeiculo?: string;
  tarefaId?: number;
  motoristaId?: number;
  nomeMotorista?: string;
  dataAbastecimento: string;
  tipoCombustivel: string;
  litrosKwh: number;
  valorUnitario?: number;
  valorTotal: number;
  postoLocal?: string;
  latitude?: number;
  longitude?: number;
  temRecibo: boolean;
  reciboExpiraEm?: string;
  createdAt?: string;
}
