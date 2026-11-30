import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FotoEditorial } from '../editorial/fotos';
import { CreditoFotoComponent } from './credito-foto';

export interface Miga {
  etiqueta: string;
  ruta?: string;
}

/**
 * Encabezado de página interior de la maqueta: foto a sangre con neblina
 * crema arriba (donde flota el header), migas, h1 y bajada en blanco abajo a
 * la izquierda y borde de papel rasgado. El crédito queda fuera de la foto.
 */
@Component({
  selector: 'app-page-hero',
  imports: [RouterLink, CreditoFotoComponent],
  template: `
    <header class="hero" [class.con-foto]="foto()" [class.alto]="alto()">
      @if (foto(); as foto) {
        <img class="hero-foto" [src]="foto.src" [attr.srcset]="foto.srcset || null" sizes="100vw"
          [width]="foto.ancho" [height]="foto.alto" [alt]="foto.alt" fetchpriority="high" decoding="async"
          [style.object-position]="encuadre()">
        <div class="hero-velo" aria-hidden="true"></div>
      }
      <div class="hero-texto">
        @if (migas().length) {
          <nav class="migas" aria-label="Estás en">
            <ol>
              @for (miga of migas(); track miga.etiqueta; let ultima = $last) {
                <li>
                  @if (miga.ruta && !ultima) {
                    <a [routerLink]="miga.ruta">{{ miga.etiqueta }}</a>
                  } @else {
                    <span [attr.aria-current]="ultima ? 'page' : null">{{ miga.etiqueta }}</span>
                  }
                </li>
              }
            </ol>
          </nav>
        }
        <h1 class="serif">{{ titulo() }}@if (tituloSegundaLinea()) {<br><span class="segunda">{{ tituloSegundaLinea() }}</span>}</h1>
        @if (bajada()) {
          <p class="bajada">{{ bajada() }}</p>
        }
        <ng-content />
      </div>
      <svg class="hero-borde" viewBox="0 0 1440 34" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path d="M0 34V16l26 3 34-7 48 6 30-4 52 8 40-9 46 7 28-3 60 6 36-8 54 7 32-5 44 4 58-6 30 7 48-4 40 5 62-8 36 6 50-3 44 5 34-7 56 6 30-4 52 7 40-6 46 5 38-4 54 6 36-5 42 3V34Z" />
      </svg>
    </header>
    @if (foto() && conCredito()) {
      <div class="hero-credito"><app-credito-foto [foto]="foto()" /></div>
    }
  `,
  styles: `
    :host { display: block; }
    .hero { position: relative; display: flex; align-items: end; min-height: 300px; padding: 132px max(5%, calc(50% - 600px)) 64px; background: var(--arena); color: var(--tinta); overflow: hidden; }
    .hero.con-foto { min-height: clamp(380px, 33vw, 460px); color: #fff; background: #3b3029; }
    .hero.alto { min-height: clamp(520px, 44vw, 640px); }
    .hero-foto, .hero-velo { position: absolute; inset: 0; width: 100%; height: 100%; }
    .hero-foto { object-fit: cover; }
    /* Neblina crema arriba (header) y sombra cálida abajo a la izquierda (texto). */
    .hero-velo {
      background:
        linear-gradient(180deg, rgba(244, 237, 227, .92) 0, rgba(244, 237, 227, .55) 70px, rgba(244, 237, 227, 0) 150px),
        linear-gradient(75deg, rgba(28, 16, 10, .78) 0%, rgba(28, 16, 10, .5) 38%, rgba(28, 16, 10, 0) 70%),
        linear-gradient(0deg, rgba(28, 16, 10, .45) 0%, rgba(28, 16, 10, 0) 45%);
    }
    .hero-texto { position: relative; z-index: 1; max-width: 760px; }
    .migas ol { display: flex; flex-wrap: wrap; gap: 4px 10px; margin: 0; padding: 0; list-style: none; font-size: 13px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; }
    .migas li + li::before { content: '›'; margin-right: 10px; }
    .migas a { display: inline-flex; min-height: 24px; align-items: center; color: inherit; text-decoration: none; }
    .migas a:hover { text-decoration: underline; text-underline-offset: 3px; }
    h1 { margin-top: 12px; font-size: clamp(40px, 5vw, 64px); font-weight: 600; line-height: 1.04; letter-spacing: -.015em; text-shadow: 0 2px 18px rgba(0, 0, 0, .25); }
    .segunda { font-style: italic; font-weight: 500; }
    .bajada { max-width: 56ch; margin-top: 14px; font-size: clamp(17px, 1.5vw, 20px); line-height: 1.5; }
    .con-foto .bajada { color: rgba(255, 255, 255, .95); text-shadow: 0 1px 10px rgba(0, 0, 0, .3); }
    .con-foto :focus-visible { outline-color: #fff; }
    .hero-borde { position: absolute; left: 0; right: 0; bottom: -1px; width: 100%; height: 26px; fill: var(--papel); }
    .hero-credito { padding: 0 max(5%, calc(50% - 600px)); }
    @media (max-width: 700px) {
      .hero { padding-top: 112px; padding-bottom: 48px; }
      .hero.con-foto { min-height: 360px; }
      .hero.alto { min-height: 520px; }
    }
  `,
})
export class PageHeroComponent {
  readonly titulo = input.required<string>();
  /** Segunda línea en itálica, como «sus regiones» o «en el mapa» de la maqueta. */
  readonly tituloSegundaLinea = input('');
  readonly bajada = input('');
  readonly foto = input<FotoEditorial | null>(null);
  readonly migas = input<Miga[]>([]);
  readonly encuadre = input('center');
  readonly alto = input(false);
  readonly conCredito = input(true);
}
