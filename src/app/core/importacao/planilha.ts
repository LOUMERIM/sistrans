/** Leitura de planilhas CSV para a importação em lote (separador ";" — ou "," se for o que o arquivo usa). */

export interface LinhaPlanilha {
  /** Número da linha no arquivo (o cabeçalho é a 1; a primeira linha de dados é a 2). */
  numero: number;
  valores: Record<string, string>;
}

export interface Planilha {
  colunas: string[];
  linhas: LinhaPlanilha[];
}

/** Cabeçalho "Placa Veículo" → "placa_veiculo" (minúsculas, sem espaços nas pontas, espaço vira "_"). */
export function normalizarColuna(nome: string): string {
  return nome.replace(/^﻿/, '').trim().toLowerCase().replace(/\s+/g, '_');
}

/** Decodifica o arquivo: UTF-8 e, se não for UTF-8 válido (CSV "ANSI" do Excel), Windows-1252. */
export function decodificarTexto(bytes: ArrayBuffer): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('windows-1252').decode(bytes);
  }
}

export function lerCsv(texto: string): Planilha {
  const limpo = texto.replace(/^﻿/, '');
  const primeira = limpo.split(/\r?\n/, 1)[0] ?? '';
  const sep = !primeira.includes(';') && primeira.includes(',') ? ',' : ';';

  // Separa em registros respeitando aspas ("a;b" e "" dentro de campo).
  const registros: string[][] = [];
  let campo = '', registro: string[] = [], aspas = false;
  for (let i = 0; i < limpo.length; i++) {
    const c = limpo[i];
    if (aspas) {
      if (c === '"' && limpo[i + 1] === '"') { campo += '"'; i++; }
      else if (c === '"') aspas = false;
      else campo += c;
    } else if (c === '"') aspas = true;
    else if (c === sep) { registro.push(campo); campo = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && limpo[i + 1] === '\n') i++;
      registro.push(campo); campo = '';
      registros.push(registro); registro = [];
    } else campo += c;
  }
  if (campo !== '' || registro.length) { registro.push(campo); registros.push(registro); }

  if (!registros.length) return { colunas: [], linhas: [] };
  const colunas = registros[0].map(normalizarColuna);
  const linhas: LinhaPlanilha[] = [];
  registros.slice(1).forEach((r, i) => {
    if (r.every(v => v.trim() === '')) return;               // linha em branco
    const valores: Record<string, string> = {};
    colunas.forEach((col, k) => { if (col) valores[col] = (r[k] ?? '').trim(); });
    linhas.push({ numero: i + 2, valores });
  });
  return { colunas, linhas };
}
