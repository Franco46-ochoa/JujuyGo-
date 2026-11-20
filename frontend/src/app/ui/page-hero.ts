import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { FotoEditorial } from '../editorial/fotos';
import { CreditoFotoComponent } from './credito-foto';

export interface Miga {
  etiqueta: string;
  ruta?: string;
}

/** Encabezado de página interior: foto a sangre, migas, h1 y bajada. */
@Component({
  selector: 'app-page-hero',
  imports: [RouterLink, CreditoFotoComponent],
  template: `
    <header class="hero" [class.con-foto]="foto()">
      @if (foto(); as foto) {
        <img class="hero-foto" [src]="foto.src" [attr.srcset]="foto.srcset || null" sizes="100vw"
          [width]="foto.ancho" [height]="foto.alto" [alt]="foto.alt" fetchpriority="high" decoding="async">
        <div class="hero-velo" aria-hidden="true"></div>
      }
      <div class="hero-texto">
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
        <h1 class="serif">{{ titulo() }}</h1>
        @if (bajada()) {
          <p class="bajada">{{ bajada() }}</p>
        }
        <ng-content />
      </div>
      <svg class="hero-borde" viewBox="0 0 1440 24" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <path d="M0 24V10l40 4 60-6 70 7 55-5 80 6 60-8 75 7 50-4 90 6 70-7 65 5 80-4 60 6 75-7 60 5 85-3 70 6 55-6 80 5 60-4 70 6V24Z" />
      </svg>
    </header>
    @if (foto()) {
      <div class="hero-credito"><app-credito-foto [foto]="foto()" /></div>
    }
  `,
  styles: `
    :host { display: block; }
    .hero { position: relative; display: flex; align-items: end; min-height: 240px; padding: 48px max(5%, calc(50% - 576px)) 56px; background: var(--arena); color: var(--tinta); overflow: hidden; }
    .hero.con-foto { min-height: clamp(280px, 38vw, 380px); color: #fff; background: #3b3029; }
    .hero-foto, .hero-velo { position: absolute; inset: 0; width: 100%; height: 100%; }
    .hero-foto { object-fit: cover; }
    .hero-velo { background: linear-gradient(90deg, rgba(20, 10, 6, .78) 0%, rgba(20, 10, 6, .48) 55%, rgba(20, 10, 6, .2) 100%); }
    .hero-texto { position: relative; z-index: 1; max-width: 720px; }
    .migas ol { display: flex; flex-wrap: wrap; gap: 4px 10px; margin: 0; padding: 0; list-style: none; font-size: 14px; }
    .migas li + li::before { content: '›'; margin-right: 10px; opacity: .8; }
    .migas a { display: inline-flex; min-height: 24px; align-items: center; color: inherit; text-underline-offset: 3px; }
    h1 { margin-top: 12px; font-size: clamp(36px, 5vw, 56px); font-weight: 500; line-height: 1.1; letter-spacing: -.01em; }
    .bajada { max-width: 60ch; margin-top: 12px; font-size: clamp(17px, 1.6vw, 20px); line-height: 1.5; }
    .con-foto .bajada { color: rgba(255, 255, 255, .94); }
    .hero-borde { position: absolute; left: 0; right: 0; bottom: -1px; width: 100%; height: 18px; fill: var(--papel); }
    .hero-credito { padding: 0 max(5%, calc(50% - 576px)); }
  `,
})
export class PageHeroComponent {
  readonly titulo = input.required<string>();
  readonly bajada = input('');
  readonly foto = input<FotoEditorial | null>(null);
  readonly migas = input<Miga[]>([]);
}
