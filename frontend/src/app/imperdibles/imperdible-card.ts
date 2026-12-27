import { Component, computed, inject, input } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { switchMap } from 'rxjs';
import { AccesoService } from '../acceso';
import { Lugar } from '../catalogo.types';
import { fotoDeLugar } from '../editorial/fotos';
import { CreditoFotoComponent } from '../ui/credito-foto';
import { IconoComponent } from '../ui/icono';

/**
 * Tarjeta de Imperdibles: «Cómo llegar» y duración salen de la consulta real
 * desde la Terminal (llegada estimada de la fuente), nunca de la maqueta.
 */
@Component({
  selector: 'app-imperdible-card',
  imports: [RouterLink, IconoComponent, CreditoFotoComponent],
  template: `
    @let l = lugar();
    <article class="tarjeta">
      @if (foto(); as foto) {
        <img [src]="foto.src" [attr.srcset]="foto.srcset || null" sizes="(max-width: 640px) 92vw, (max-width: 1100px) 45vw, 280px"
          [width]="foto.ancho" [height]="foto.alto" [alt]="foto.alt" loading="lazy" decoding="async">
      } @else {
        <div class="sin-foto" aria-hidden="true"><app-icono nombre="montana" [tamano]="40" [trazo]="1.4" /></div>
      }
      <div class="cuerpo">
        <h3 class="serif"><a [routerLink]="['/lugares', l.slug]">{{ l.nombre }}</a></h3>
        <p class="donde">{{ l.datos_json.localidad || l.zona }}</p>
        <p class="acceso">
          @if (acceso(); as a) {
            <span>Cómo llegar: {{ textoAcceso() }}</span>
            @if (a.duracion) {
              <span class="duracion" title="Duración del colectivo desde la Terminal de SS. de Jujuy, según la llegada estimada de la fuente">
                <app-icono nombre="reloj" [tamano]="16" /> {{ a.duracion }}<span class="solo-lector"> estimado desde la Terminal</span>
              </span>
            }
          } @else {
            <span class="cargando">Consultando cómo llegar…</span>
          }
        </p>
        <span class="flecha" aria-hidden="true"><app-icono nombre="flecha" [tamano]="18" [trazo]="2" /></span>
      </div>
      <div class="acciones">
        <a [routerLink]="['/mapas']" [queryParams]="{ zona: l.zona_slug, lugar: l.slug }">Ver en el mapa<span class="solo-lector">: {{ l.nombre }}</span></a>
        <a [routerLink]="['/travesia']" [queryParams]="{ agregar: l.slug }">Sumar<span class="solo-lector"> {{ l.nombre }} a mi travesía</span></a>
      </div>
    </article>
    <app-credito-foto [foto]="foto()" />
  `,
  styles: `
    :host { display: block; }
    .tarjeta { display: flex; height: 100%; flex-direction: column; overflow: hidden; border-radius: 10px; background: var(--crema); box-shadow: var(--sombra-tarjeta); }
    img, .sin-foto { display: block; width: 100%; height: auto; aspect-ratio: 16 / 10; object-fit: cover; }
    .sin-foto { display: grid; place-items: center; background: var(--arena); color: var(--oxido); }
    .cuerpo { position: relative; flex: 1; padding: 14px 54px 12px 16px; }
    h3 { font-size: 19px; font-weight: 600; line-height: 1.2; }
    h3 a { color: var(--tinta); text-decoration: none; }
    h3 a::after { content: ''; position: absolute; inset: 0; }
    h3 a:focus-visible { outline: none; }
    .cuerpo:has(h3 a:focus-visible) { outline: 2px solid var(--oxido); outline-offset: -2px; }
    .donde { margin-top: 2px; color: var(--t60); font-size: 14px; }
    .acceso { display: flex; flex-wrap: wrap; gap: 4px 12px; margin-top: 8px; font-size: 14px; }
    .duracion { display: inline-flex; align-items: center; gap: 4px; font-weight: 700; }
    .cargando { color: var(--t60); }
    .flecha { position: absolute; right: 14px; bottom: 14px; display: inline-flex; width: 32px; height: 32px; align-items: center; justify-content: center; border: 1.5px solid var(--tinta); border-radius: 50%; }
    .tarjeta:hover .flecha { background: var(--tinta); color: var(--papel); }
    .acciones { display: flex; gap: 0 16px; padding: 0 16px 8px; border-top: 1px solid var(--t14); }
    .acciones a { display: inline-flex; min-height: 44px; align-items: center; color: var(--oxido); font-size: 14px; font-weight: 600; text-underline-offset: 3px; }
  `,
})
export class ImperdibleCardComponent {
  readonly lugar = input.required<Lugar>();
  private readonly accesoService = inject(AccesoService);
  protected readonly foto = computed(() => fotoDeLugar(this.lugar()));
  protected readonly acceso = toSignal(
    toObservable(computed(() => this.lugar().slug)).pipe(switchMap(slug => this.accesoService.resumen(slug))),
  );
  protected readonly textoAcceso = computed(() => {
    const t = this.acceso()?.texto;
    return t ? t.charAt(0).toLowerCase() + t.slice(1) : '';
  });
}
