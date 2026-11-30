import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Hospedaje } from '../hospedaje.types';
import { IconoComponent } from './icono';
import { IlustracionLugarComponent } from './ilustracion-lugar';

/** Solo http/https: cualquier otro destino equivale a contacto ausente. */
export function contactoSeguro(url: string | null | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null;
  } catch {
    return null;
  }
}

/**
 * Tarjeta de alojamiento con el mismo lenguaje que la de lugares (Zonas).
 * No hay fotos de alojamientos con permiso: lleva ilustración, nunca la
 * foto de la localidad presentada como si fuera del hotel.
 */
@Component({
  selector: 'app-hospedaje-card',
  imports: [RouterLink, IconoComponent, IlustracionLugarComponent],
  template: `
    @let h = hospedaje();
    <article class="tarjeta">
      <div class="media">
        <app-ilustracion-lugar motivo="casa" />
        <span class="chip"><app-icono nombre="pin" [tamano]="14" [trazo]="2.2" /> {{ h.localidad }}</span>
        <span class="tipo">{{ tipo() }}</span>
        <svg class="onda" viewBox="0 0 400 24" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          <path d="M0 24V14C40 4 80 2 120 9s82 14 124 6S330 0 400 10V24Z" />
        </svg>
      </div>
      <div class="cuerpo">
        <h3 class="serif">{{ h.nombre }}</h3>
        @if (h.descripcion) { <p class="descripcion">{{ h.descripcion }}</p> }
        <p class="verificacion" [class.verificado]="h.verificado">
          <app-icono [nombre]="h.verificado ? 'check' : 'alerta'" [tamano]="15" [trazo]="2" />
          {{ h.verificado ? 'Dato verificado' : 'Datos por verificar' }} · Fuente: {{ h.fuente }}
        </p>
      </div>
      <div class="acciones">
        @if (contacto(); as url) {
          <a class="accion-principal" [href]="url" target="_blank" rel="noopener noreferrer">
            Consultar alojamiento <span class="flecha" aria-hidden="true"><app-icono nombre="flecha" [tamano]="18" [trazo]="2.2" /></span><span class="solo-lector"> (se abre en otra pestaña)</span>
          </a>
        } @else {
          <button type="button" class="sin-contacto" disabled [attr.aria-describedby]="'sin-contacto-' + h.slug">Contacto no disponible</button>
          <span class="solo-lector" [id]="'sin-contacto-' + h.slug">Todavía no tenemos un contacto verificado de este alojamiento.</span>
        }
        <a class="explorar" [routerLink]="['/explorar']" [queryParams]="{ localidad: h.localidad }">Qué ver en {{ h.localidad }}</a>
      </div>
    </article>
  `,
  styles: `
    :host { display: block; height: 100%; }
    .tarjeta { display: flex; height: 100%; flex-direction: column; overflow: hidden; border-radius: 18px; background: #fff; box-shadow: 0 1px 2px rgba(36, 22, 16, .06), 0 12px 30px rgba(36, 22, 16, .09); transition: transform .3s cubic-bezier(.2, .8, .2, 1), box-shadow .3s ease; }
    .tarjeta:hover { transform: translateY(-4px); box-shadow: 0 2px 4px rgba(36, 22, 16, .06), 0 22px 44px rgba(36, 22, 16, .15); }
    .media { position: relative; aspect-ratio: 16 / 9; overflow: hidden; }
    .media app-ilustracion-lugar { position: absolute; inset: 0; }
    .chip { position: absolute; z-index: 1; top: 12px; left: 12px; display: inline-flex; max-width: calc(100% - 120px); align-items: center; gap: 4px; padding: 5px 10px 5px 8px; overflow: hidden; border-radius: 999px; background: rgba(255, 255, 255, .94); color: var(--tinta); font: 600 13px/1.2 var(--sans); white-space: nowrap; text-overflow: ellipsis; box-shadow: 0 2px 8px rgba(0, 0, 0, .1); }
    .chip app-icono { color: var(--oxido); }
    .tipo { position: absolute; z-index: 1; top: 12px; right: 12px; padding: 5px 10px; border-radius: 999px; background: var(--verde-logo); color: var(--papel); font: 700 13px/1.2 var(--sans); letter-spacing: .04em; }
    .onda { position: absolute; z-index: 1; left: 0; right: 0; bottom: -1px; width: 100%; height: 18px; fill: #fff; }
    .cuerpo { padding: 8px 18px 4px; }
    h3 { font-size: 22px; font-weight: 600; line-height: 1.18; }
    .descripcion { margin-top: 8px; color: var(--t60); font-size: 15px; line-height: 1.5; }
    .verificacion { display: flex; align-items: center; gap: 6px; margin-top: 10px; color: #6b3a14; font-size: 14px; }
    .verificacion.verificado { color: #244536; }
    .acciones { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 14px; margin: auto 18px 0; padding: 12px 0 14px; border-top: 1px solid var(--t14); }
    .accion-principal { display: inline-flex; min-height: 44px; align-items: center; gap: 10px; color: var(--tinta); font-weight: 700; text-decoration: none; }
    .flecha { display: inline-flex; width: 40px; height: 40px; align-items: center; justify-content: center; border: 1.5px solid rgba(181, 73, 42, .35); border-radius: 50%; background: #FBEDE4; color: var(--oxido); transition: background-color .2s ease, color .2s ease; }
    .accion-principal:hover .flecha { background: var(--oxido); color: #fff; }
    .sin-contacto { min-height: 36px; padding: 6px 12px; border: 1px dashed var(--t30); border-radius: 999px; background: transparent; color: var(--t60); font: 600 14px var(--sans); cursor: not-allowed; }
    .explorar { display: inline-flex; min-height: 44px; align-items: center; color: var(--oxido); font-size: 14px; font-weight: 700; text-underline-offset: 3px; }
    @media (prefers-reduced-motion: reduce) { .tarjeta { transition: none; } .tarjeta:hover { transform: none; } }
  `,
})
export class HospedajeCardComponent {
  readonly hospedaje = input.required<Hospedaje>();
  readonly tipo = input('');
  protected readonly contacto = computed(() => contactoSeguro(this.hospedaje().contacto_url));
}
