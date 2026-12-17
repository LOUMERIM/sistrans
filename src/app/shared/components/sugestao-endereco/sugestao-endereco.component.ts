import { Component, Input } from '@angular/core';
import { EnderecoSugestao } from '../../../core/services/geo.service';

/** Uma linha da lista de endereços: nome em destaque, detalhe embaixo e a etiqueta dos locais conhecidos. */
@Component({
  selector: 'app-sugestao-endereco',
  standalone: true,
  template: `
    <span class="linha">
      <span class="rotulo">{{ s.rotulo || s.descricao }}</span>
      @if (s.origem === 'LOCAL_CONHECIDO') { <span class="etiqueta">Local conhecido</span> }
    </span>
    @if (s.detalhe) { <small class="detalhe">{{ s.detalhe }}</small> }
  `,
  styles: [`
    :host { display: block; line-height: 1.25; padding: 6px 0; white-space: normal; }
    .linha { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .rotulo { font-weight: 500; }
    .detalhe { display: block; opacity: .7; font-size: 12px; }
    .etiqueta { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: .04em;
                padding: 1px 6px; border-radius: 4px; background: #e8f0fe; color: #1a4fa0; }
  `]
})
export class SugestaoEnderecoComponent {
  @Input({ required: true }) s!: EnderecoSugestao;
}
