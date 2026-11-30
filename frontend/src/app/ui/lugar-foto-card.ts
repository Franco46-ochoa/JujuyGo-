import { Component, computed, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Lugar } from '../catalogo.types';
import { fotoDeLugar } from '../editorial/fotos';
import { FavoritosService } from '../favoritos.service';
import { IconoComponent } from './icono';
import { IlustracionLugarComponent } from './ilustracion-lugar';

/**
 * Tarjeta de lugar (revisión 2026-11): foto con chip de localidad y corazón,
 * borde ondulado hacia el cuerpo crema, título serif con flecha óxido y el
 * crédito de la foto dentro de la tarjeta. Sin foto específica del lugar,
 * lleva una ilustración de línea (nunca otra foto presentada como suya).
 */
@Component({
  selector: 'app-lugar-foto-card',
  imports: [RouterLink, IconoComponent, IlustracionLugarComponent],
  host: { '[class.ancha]': 'ancha()' },
  template: `
    @let l = lugar();
    @let favorito = favoritos.es(l.slug);
    <article class="tarjeta" [class.sin-foto]="!foto()">
      <div class="media">
        @if (foto(); as foto) {
          <img [src]="foto.src" [attr.srcset]="foto.srcset || null" [attr.sizes]="sizes()"
            [width]="foto.ancho" [height]="foto.alto" [alt]="foto.alt" loading="lazy" decoding="async">
        } @else {
          <app-ilustracion-lugar [motivo]="motivo()" />
        }
        @if (localidad()) {
          <span class="chip"><app-icono nombre="pin" [tamano]="14" [trazo]="2.2" /> {{ localidad() }}</span>
        }
        <button type="button" class="corazon" [class.activo]="favorito" [attr.aria-pressed]="favorito"
          (click)="favoritos.alternar(l.slug)">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path d="M12 20s-7.5-4.6-7.5-10.1A4.4 4.4 0 0 1 12 7.3a4.4 4.4 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20Z" />
          </svg>
          <span class="solo-lector">{{ favorito ? 'Quitar de favoritos' : 'Guardar en favoritos' }}: {{ l.nombre }}</span>
        </button>
        <svg class="onda" viewBox="0 0 400 24" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <path d="M0 24V14C40 4 80 2 120 9s82 14 124 6S330 0 400 10V24Z" />
        </svg>
      </div>
      <div class="cuerpo">
        <h3 class="serif"><a [routerLink]="['/lugares', l.slug]">{{ l.nombre }}</a></h3>
        <p class="dato"><app-icono [nombre]="iconoDato()" [tamano]="16" [trazo]="1.8" /> {{ dato() || l.datos_json.localidad || l.zona }}</p>
        <span class="flecha" aria-hidden="true"><app-icono nombre="flecha" [tamano]="18" [trazo]="2.2" /></span>
      </div>
      @if (foto(); as foto) {
        <p class="credito">
          <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M4 8h3l2-2.5h6L17 8h3v11H4Z" /><circle cx="12" cy="13" r="3.4" /></svg>
          <span>Foto: {{ foto.autor }} · {{ foto.licencia }}
            <a [href]="foto.fuente" target="_blank" rel="noopener noreferrer">ver original<span class="solo-lector"> (se abre en otra pestaña)</span></a></span>
        </p>
      }
      @if (conAcciones()) {
        <div class="acciones">
          <a [routerLink]="['/mapas']" [queryParams]="{ zona: l.zona_slug, lugar: l.slug }">Ver en el mapa<span class="solo-lector">: {{ l.nombre }}</span></a>
          <a [routerLink]="['/travesia']" [queryParams]="{ agregar: l.slug }">Sumar a mi travesía<span class="solo-lector">: {{ l.nombre }}</span></a>
        </div>
      }
    </article>
  `,
  styles: `
    :host { display: block; height: 100%; }
    .tarjeta {
      position: relative;
      display: flex;
      height: 100%;
      flex-direction: column;
      overflow: hidden;
      border-radius: 18px;
      background: #fff;
      box-shadow: 0 1px 2px rgba(36, 22, 16, .06), 0 12px 30px rgba(36, 22, 16, .09);
      transition: transform .3s cubic-bezier(.2, .8, .2, 1), box-shadow .3s ease;
    }
    .tarjeta:hover { transform: translateY(-4px); box-shadow: 0 2px 4px rgba(36, 22, 16, .06), 0 22px 44px rgba(36, 22, 16, .15); }
    .media { position: relative; aspect-ratio: 4 / 3; overflow: hidden; background: var(--arena); }
    :host(.ancha) .media { aspect-ratio: auto; height: 100%; min-height: 220px; }
    .media img, .media app-ilustracion-lugar { position: absolute; inset: 0; width: 100%; height: 100%; }
    .media img { object-fit: cover; transition: transform .8s cubic-bezier(.2, .8, .2, 1); }
    .tarjeta:hover .media img { transform: scale(1.05); }
    .chip {
      position: absolute;
      z-index: 2;
      top: 12px;
      left: 12px;
      display: inline-flex;
      max-width: calc(100% - 76px);
      align-items: center;
      gap: 4px;
      padding: 5px 10px 5px 8px;
      overflow: hidden;
      border-radius: 999px;
      background: rgba(255, 255, 255, .94);
      color: var(--tinta);
      font: 600 13px/1.2 var(--sans);
      white-space: nowrap;
      text-overflow: ellipsis;
      box-shadow: 0 2px 8px rgba(0, 0, 0, .12);
    }
    .chip app-icono { color: var(--oxido); }
    .corazon {
      position: absolute;
      z-index: 2;
      top: 6px;
      right: 6px;
      display: inline-flex;
      width: 44px;
      height: 44px;
      align-items: center;
      justify-content: center;
      border: 0;
      border-radius: 50%;
      background: transparent;
      color: #fff;
      cursor: pointer;
      filter: drop-shadow(0 1px 3px rgba(0, 0, 0, .45));
    }
    .sin-foto .corazon { color: var(--oxido); filter: none; }
    .corazon path { fill: transparent; stroke: currentColor; stroke-width: 2; stroke-linejoin: round; transition: fill .2s ease; }
    .corazon.activo { color: #E2563A; }
    .corazon.activo path { fill: currentColor; }
    .corazon:active svg { transform: scale(.88); }
    .corazon:focus-visible { outline-color: #fff; outline-offset: -2px; }
    .onda { position: absolute; z-index: 1; left: 0; right: 0; bottom: -1px; width: 100%; height: 18px; fill: #fff; }
    /* Sin posición propia: el enlace estirado del título cubre toda la tarjeta. */
    .cuerpo { display: grid; grid-template-columns: 1fr auto; grid-template-areas: 'titulo flecha' 'dato flecha'; align-items: center; column-gap: 12px; padding: 10px 16px 14px 18px; }
    .cuerpo h3 { grid-area: titulo; }
    .cuerpo .dato { grid-area: dato; }
    h3 { font-size: 21px; font-weight: 600; line-height: 1.18; }
    h3 a { color: var(--tinta); text-decoration: none; }
    /* Toda la tarjeta es clickeable a través del enlace del título. */
    h3 a::after { content: ''; position: absolute; inset: 0; }
    h3 a:focus-visible { outline: none; }
    .tarjeta:has(h3 a:focus-visible) { outline: 2px solid var(--oxido); outline-offset: 3px; }
    .dato { display: flex; align-items: center; gap: 6px; margin-top: 6px; color: var(--t60); font-size: 14px; }
    .dato app-icono { color: #E07B39; }
    .flecha {
      grid-area: flecha;
      display: inline-flex;
      width: 44px;
      height: 44px;
      align-items: center;
      justify-content: center;
      border: 1.5px solid rgba(181, 73, 42, .35);
      border-radius: 50%;
      background: #FBEDE4;
      color: var(--oxido);
      transition: background-color .2s ease, color .2s ease, transform .25s ease;
    }
    .tarjeta:hover .flecha { background: var(--oxido); color: #fff; transform: translateX(2px); }
    .credito {
      position: relative;
      z-index: 2;
      display: flex;
      align-items: flex-start;
      gap: 6px;
      margin: auto 18px 0;
      padding: 10px 0 12px;
      border-top: 1px solid var(--t14);
      color: var(--t60);
      font-size: 14px;
      line-height: 1.3;
    }
    .credito svg { flex: none; margin-top: 2px; fill: none; stroke: currentColor; stroke-width: 1.8; }
    .credito a { display: inline-flex; min-height: 24px; align-items: center; margin-left: 4px; padding-left: 8px; border-left: 1px solid var(--t30); color: var(--tinta); text-underline-offset: 2px; }
    .acciones { position: relative; z-index: 2; display: flex; flex-wrap: wrap; gap: 0 16px; padding: 0 18px 10px; border-top: 1px solid var(--t14); }
    .acciones a { display: inline-flex; min-height: 44px; align-items: center; color: var(--oxido); font-size: 14px; font-weight: 600; text-underline-offset: 3px; }
    :host(.ancha) .tarjeta { display: grid; grid-template-columns: 1.35fr 1fr; grid-template-rows: 1fr auto auto; }
    :host(.ancha) .media { grid-row: 1 / -1; }
    :host(.ancha) .onda { display: none; }
    :host(.ancha) .cuerpo { align-self: center; padding: 22px 18px 14px 22px; }
    :host(.ancha) h3 { font-size: 26px; }
    :host(.ancha) .credito { margin-inline: 22px; }
    @media (max-width: 640px) {
      :host(.ancha) .tarjeta { display: flex; }
      :host(.ancha) .media { aspect-ratio: 4 / 3; height: auto; min-height: 0; }
      :host(.ancha) .onda { display: block; }
    }
    @media (prefers-reduced-motion: reduce) {
      .tarjeta, .media img, .flecha { transition: none; }
      .tarjeta:hover, .tarjeta:hover .media img, .tarjeta:hover .flecha { transform: none; }
    }
  `,
})
export class LugarFotoCardComponent {
  protected readonly favoritos = inject(FavoritosService);
  readonly lugar = input.required<Lugar>();
  /** Dato real que acompaña el nombre (localidad, altitud, acceso). */
  readonly dato = input('');
  readonly iconoDato = input<'estrella' | 'reloj' | 'montana' | 'colectivo' | 'pin'>('estrella');
  readonly sizes = input('(max-width: 640px) 92vw, (max-width: 1100px) 45vw, 300px');
  readonly conAcciones = input(false);
  /** Ocupa dos columnas en la grilla (mosaico de Zonas). */
  readonly ancha = input(false);
  protected readonly foto = computed(() => fotoDeLugar(this.lugar()));
  protected readonly localidad = computed(() => this.lugar().datos_json.localidad?.trim() ?? '');
  /** Motivo de la ilustración sin foto: capilla para monumentos e iglesias, cerro para el resto. */
  protected readonly motivo = computed(() =>
    /monumento|iglesia|capilla|cabildo|plaza|museo/i.test(`${this.lugar().nombre} ${this.lugar().slug}`) ? 'capilla' as const : 'cerro' as const);
}
