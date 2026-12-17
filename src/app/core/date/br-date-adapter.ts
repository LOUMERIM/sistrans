import { Provider } from '@angular/core';
import { DateAdapter, MAT_DATE_FORMATS, MAT_DATE_LOCALE, MatDateFormats, NativeDateAdapter } from '@angular/material/core';

/**
 * Datepicker no formato brasileiro (dd/MM/aaaa).
 *
 * O NativeDateAdapter padrão entende o texto digitado no formato americano (MM/dd/aaaa): "02/12/2026" virava 12 de
 * fevereiro. Aqui o texto digitado é lido como dia/mês/ano e a exibição continua em dd/MM/aaaa.
 */
export class BrDateAdapter extends NativeDateAdapter {
  override parse(valor: unknown): Date | null {
    if (typeof valor === 'number') return new Date(valor);
    if (typeof valor !== 'string') return valor ? new Date(valor as Date) : null;
    const texto = valor.trim();
    if (!texto) return null;
    const m = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2}|\d{4})$/.exec(texto);
    if (!m) return new Date(NaN);                       // texto fora do padrão: data inválida (o campo mostra o erro)
    const dia = +m[1], mes = +m[2];
    const ano = m[3].length === 2 ? 2000 + +m[3] : +m[3];
    const data = new Date(ano, mes - 1, dia);
    // rejeita 31/02, 45/13 etc. (o Date "rola" para o mês seguinte)
    return data.getFullYear() === ano && data.getMonth() === mes - 1 && data.getDate() === dia ? data : new Date(NaN);
  }
}

export const FORMATOS_DATA_BR: MatDateFormats = {
  parse: { dateInput: 'dd/MM/yyyy' },
  display: {
    dateInput: { year: 'numeric', month: '2-digit', day: '2-digit' },
    monthYearLabel: { year: 'numeric', month: 'short' },
    dateA11yLabel: { year: 'numeric', month: 'long', day: 'numeric' },
    monthYearA11yLabel: { year: 'numeric', month: 'long' },
  },
};

/** Para usar em `providers` dos componentes que têm datepicker (sobrepõe o adaptador do MatNativeDateModule). */
export function provideDatasBrasileiras(): Provider[] {
  return [
    { provide: MAT_DATE_LOCALE, useValue: 'pt-BR' },
    { provide: DateAdapter, useClass: BrDateAdapter },
    { provide: MAT_DATE_FORMATS, useValue: FORMATOS_DATA_BR },
  ];
}
