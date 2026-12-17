// ---------------------------------------------------------------------
//  Paleta do app — espelha os tokens do web (src/styles.scss: :root e
//  html.dark-theme), para o mobile ficar visualmente idêntico à feature web.
//  Identidade do protótipo "Lavrado em Pauta": tinta #1F3A5F + âmbar #E59A1C sobre papel #FAF8F4.
// ---------------------------------------------------------------------

export interface Cores {
  // Marca
  marca: string;         // navy (topo/brand)
  accent: string;        // dourado
  primaria: string;      // azul de ação (botões primários)
  primariaEscura: string;
  onPrimary: string;

  // Superfícies
  fundo: string;         // fundo da página
  surface: string;       // cards
  surfaceAlt: string;    // cabeçalhos/hover
  barra: string;         // header/tab bar

  // Texto
  texto: string;         // corpo
  textoForte: string;    // títulos/números
  textoSuave: string;    // metadados
  textoMuted: string;    // vazios/disabled

  // Bordas / sombra
  borda: string;
  bordaSuave: string;
  sombra: string;

  // Semânticas (cor + fundo)
  success: string; successBg: string;
  warning: string; warningBg: string;
  perigo: string;  perigoBg: string;
  info: string;    infoBg: string;

  // Status de viagem
  agendada: string;
  emAndamento: string;
  concluida: string;
  cancelada: string;
}

export const paletaClara: Cores = {
  marca: '#1F3A5F',
  accent: '#E59A1C',
  primaria: '#1F3A5F',
  primariaEscura: '#14263F',
  onPrimary: '#ffffff',

  fundo: '#FAF8F4',
  surface: '#ffffff',
  surfaceAlt: '#E8EEF7',
  barra: '#ffffff',

  texto: '#1A1D23',
  textoForte: '#14263F',
  textoSuave: '#4D5563',
  textoMuted: '#6B7280',

  borda: '#D5D9E0',
  bordaSuave: '#E6E3DC',
  sombra: 'rgba(15, 23, 42, 0.10)',

  success: '#2E7D32', successBg: '#E8F5E9',
  warning: '#E65100', warningBg: '#FFF3E0',
  perigo: '#C62828',  perigoBg: '#FFEBEE',
  info: '#1F3A5F',    infoBg: '#E3F2FD',

  agendada: '#E65100',
  emAndamento: '#1F3A5F',
  concluida: '#2E7D32',
  cancelada: '#9E9E9E',
};

export const paletaEscura: Cores = {
  marca: '#1B2029',
  accent: '#E59A1C',
  primaria: '#4775B8',
  primariaEscura: '#8FB4F0',
  onPrimary: '#ffffff',

  fundo: '#12151B',
  surface: '#1B2029',
  surfaceAlt: '#223049',
  barra: '#1B2029',

  texto: '#D7DCE5',
  textoForte: '#F1F3F7',
  textoSuave: '#B8C0CE',
  textoMuted: '#8A93A3',

  borda: '#343B4A',
  bordaSuave: '#2A303C',
  sombra: 'rgba(0, 0, 0, 0.4)',

  success: '#4ADE80', successBg: 'rgba(74, 222, 128, 0.15)',
  warning: '#FB923C', warningBg: 'rgba(251, 146, 60, 0.15)',
  perigo: '#F87171',  perigoBg: 'rgba(248, 113, 113, 0.15)',
  info: '#8FB4F0',    infoBg: 'rgba(96, 165, 250, 0.15)',

  agendada: '#FB923C',
  emAndamento: '#8FB4F0',
  concluida: '#4ADE80',
  cancelada: '#64748B',
};

// Rótulos e mapeamentos de status
export const rotulosTipoOcorrencia: Record<string, string> = {
  ACIDENTE: 'Acidente',
  AVARIA_CARGA: 'Avaria de carga',
  PROBLEMA_MECANICO: 'Problema mecânico',
  ATRASO: 'Atraso',
  DESVIO_ROTA: 'Desvio de rota',
  OUTRO: 'Outro',
};

export function corStatusTarefa(c: Cores, status: string): string {
  switch (status) {
    case 'AGENDADA': return c.agendada;
    case 'EM_ANDAMENTO': return c.emAndamento;
    case 'CONCLUIDA': return c.concluida;
    default: return c.cancelada;
  }
}

export function corStatusOcorrencia(c: Cores, status: string): string {
  switch (status) {
    case 'REGISTRADA': return c.warning;
    case 'EM_ANALISE': return c.info;
    case 'RESOLVIDA': return c.success;
    default: return c.cancelada;
  }
}
