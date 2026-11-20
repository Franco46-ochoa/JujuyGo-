import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Lugar } from '../catalogo.types';
import { fotoDeLugar } from '../editorial/fotos';
import { CreditoFotoComponent } from './credito-foto';

/** Tarjeta de un lugar del catálogo. Sin foto específica, queda textual. */
@Component({
  selector: 'app-place-card',
  imports: [RouterLink, CreditoFotoComponent],
  template: `
    @let l = lugar();
    <article class="tarjeta" [class.sin-foto]="!foto()">
      @if (foto(); as foto) {
        <img class="tarjeta-foto" [src]="foto.src" [attr.srcset]="foto.srcset || null" sizes="(max-width: 640px) 92vw, 360px"
          [width]="foto.ancho" [height]="foto.alto" [alt]="foto.alt" loading="lazy" decoding="async">
      }
      <div class="tarjeta-cuerpo">
        <p class="tarjeta-donde">{{ l.datos_json.localidad || l.zona }}</p>
        <h3 class="serif"><a [routerLink]="['/lugares', l.slug]">{{ l.nombre }}</a></h3>
        @if (conDescripcion()) {
          <p class="tarjeta-texto">{{ l.descripcion }}</p>
        }
        <div class="tarjeta-acciones">
          <a [routerLink]="['/mapas']" [queryParams]="{ zona: l.zona_slug, lugar: l.slug }">Ver en el mapa<span class="solo-lector">: {{ l.nombre }}</span></a>
          @if (conAgregar()) {
            <a [routerLink]="['/travesia']" [queryParams]="{ agregar: l.slug }">Sumar a mi travesía<span class="solo-lector">: {{ l.nombre }}</span></a>
          }
        </div>
        <app-credito-foto [foto]="foto()" />
      </div>
    </article>
  `,
  styles: `
    :host { display: block; }
    .tarjeta { display: flex; flex-direction: column; height: 100%; overflow: hidden; border: 1px solid var(--t14); border-radius: 8px; background: #FFF9F0; }
    .tarjeta-foto { display: block; width: 100%; height: auto; aspect-ratio: 4 / 3; object-fit: cover; }
    .sin-foto { border-top: 4px solid var(--arena); }
    .tarjeta-cuerpo { display: flex; flex: 1; flex-direction: column; padding: 16px 18px 18px; }
    .tarjeta-donde { color: var(--t60); font-size: 14px; }
    h3 { margin-top: 4px; font-size: 22px; font-weight: 500; line-height: 1.2; }
    h3 a { color: var(--tinta); text-decoration: none; }
    h3 a:hover { text-decoration: underline; text-underline-offset: 4px; }
    .tarjeta-texto { margin-top: 8px; color: var(--t60); font-size: 15px; line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
    .tarjeta-acciones { display: flex; flex-wrap: wrap; gap: 4px 16px; margin-top: auto; padding-top: 12px; }
    .tarjeta-acciones a { display: inline-flex; min-height: 44px; align-items: center; color: var(--oxido); font-size: 14px; font-weight: 600; text-underline-offset: 3px; }
  `,
})
export class PlaceCardComponent {
  readonly lugar = input.required<Lugar>();
  readonly conDescripcion = input(true);
  readonly conAgregar = input(true);
  protected readonly foto = computed(() => fotoDeLugar(this.lugar()));
}
