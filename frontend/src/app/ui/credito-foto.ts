import { Component, input } from '@angular/core';
import { FotoEditorial } from '../editorial/fotos';

/** Crédito visible de una fotografía: autor, licencia y enlace al original. */
@Component({
  selector: 'app-credito-foto',
  template: `
    @if (foto(); as foto) {
      <p class="credito">
        Foto: {{ foto.autor }} · {{ foto.licencia }} ·
        <a [href]="foto.fuente" target="_blank" rel="noopener noreferrer">ver original<span class="solo-lector"> (se abre en otra pestaña)</span></a>
      </p>
    }
  `,
  styles: `
    .credito { margin-top: 8px; color: var(--t60); font-size: 14px; line-height: 1.4; }
    .credito a { display: inline-flex; min-height: 24px; align-items: center; color: inherit; text-underline-offset: 3px; }
    :host(.sobre-oscuro) .credito { color: rgba(255, 255, 255, .86); }
  `,
})
export class CreditoFotoComponent {
  readonly foto = input<FotoEditorial | null>(null);
}
