import { Component, ElementRef, computed, input, output, signal, viewChild } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { Lugar } from '../catalogo.types';
import { fotoDeLugar } from '../editorial/fotos';
import { IconoComponent } from '../ui/icono';
import { IlustracionLugarComponent } from '../ui/ilustracion-lugar';

export interface DecisionLugar {
  slug: string;
  elegido: boolean;
}

/** Distancia horizontal (px) a partir de la cual soltar la tarjeta cuenta como decisión. */
const UMBRAL_PX = 110;
/** Velocidad (px/ms) que también decide aunque no se llegue al umbral (un «flick»). */
const UMBRAL_VELOCIDAD = 0.6;
/** Igual a la transición `.saliendo` del CSS. */
const SALIDA_MS = 260;

/**
 * Mazo de lugares estilo Tinder: una tarjeta por vez, deslizar a la derecha
 * (o ♥) para sumarla, a la izquierda (o ✕) para pasar. Teclado: ← y →.
 * Al terminar muestra lo elegido y permite volver a ver lo pasado.
 */
@Component({
  selector: 'app-mazo-lugares',
  imports: [DecimalPipe, IconoComponent, IlustracionLugarComponent],
  template: `
    @if (actual(); as l) {
      <div class="mazo" role="group" aria-roledescription="mazo de lugares" [attr.aria-label]="'Lugar ' + (indice() + 1) + ' de ' + lugares().length">
        <p class="progreso" aria-hidden="true">
          <span class="progreso-barra"><span [style.width.%]="(indice() / lugares().length) * 100"></span></span>
          {{ indice() + 1 }} de {{ lugares().length }}
        </p>
        <div class="pila">
          @for (s of siguientes(); track s.slug; let i = $index) {
            <div class="tarjeta fondo" [style.--n]="i + 1" aria-hidden="true">
              @if (foto(s); as f) {
                <img [src]="f.src" [attr.srcset]="f.srcset || null" sizes="(max-width: 640px) 90vw, 420px" alt="" loading="lazy" decoding="async">
              } @else {
                <app-ilustracion-lugar />
              }
            </div>
          }
          <article #tarjeta class="tarjeta frente" tabindex="0"
            [class.arrastrando]="arrastrando()" [class.saliendo]="saliendo() !== null"
            [style.transform]="transformacion()"
            [attr.aria-describedby]="'mazo-ayuda'"
            (pointerdown)="empezar($event)" (pointermove)="mover($event)" (pointerup)="soltar($event)" (pointercancel)="cancelar()"
            (keydown.arrowright)="decidir(true); $event.preventDefault()" (keydown.arrowleft)="decidir(false); $event.preventDefault()">
            <div class="media">
              @if (foto(l); as f) {
                <img [src]="f.src" [attr.srcset]="f.srcset || null" sizes="(max-width: 640px) 90vw, 420px" [alt]="f.alt" draggable="false" decoding="async">
              } @else {
                <app-ilustracion-lugar />
              }
              <span class="sello sello-si" [style.opacity]="opacidadSi()" aria-hidden="true">Me interesa</span>
              <span class="sello sello-no" [style.opacity]="opacidadNo()" aria-hidden="true">Paso</span>
              @if (favoritos().includes(l.slug)) {
                <span class="favorito"><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M12 20s-7.5-4.6-7.5-10.1A4.4 4.4 0 0 1 12 7.3a4.4 4.4 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20Z" /></svg> En tus favoritos</span>
              }
            </div>
            <div class="cuerpo">
              <p class="donde"><app-icono nombre="pin" [tamano]="15" [trazo]="2.2" /> {{ l.datos_json.localidad || l.zona }} · {{ l.zona }}</p>
              <h3 class="serif">{{ l.nombre }}</h3>
              <p class="descripcion">{{ l.descripcion }}</p>
              @if (l.altitud_m) { <p class="altitud">{{ l.altitud_m | number:'1.0-0' }} msnm</p> }
              @if (foto(l); as f) { <p class="credito">Foto: {{ f.autor }} · {{ f.licencia }}</p> }
            </div>
          </article>
        </div>
        <p id="mazo-ayuda" class="solo-lector">Flecha derecha para sumarlo, flecha izquierda para pasar.</p>
        <div class="botones">
          <button type="button" class="boton-redondo deshacer" [disabled]="!historial().length" (click)="deshacer()" aria-label="Deshacer la última decisión">
            <app-icono nombre="deshacer" [tamano]="20" [trazo]="2" />
          </button>
          <button type="button" class="boton-redondo mazo-no" (click)="decidir(false)" [attr.aria-label]="'Pasar: ' + l.nombre">
            <app-icono nombre="cerrar" [tamano]="28" [trazo]="2.6" />
          </button>
          <button type="button" class="boton-redondo mazo-si" (click)="decidir(true)" [attr.aria-label]="'Me interesa: ' + l.nombre">
            <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M12 20s-7.5-4.6-7.5-10.1A4.4 4.4 0 0 1 12 7.3a4.4 4.4 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20Z" /></svg>
          </button>
          <button type="button" class="saltar" (click)="terminar()">Ver resumen</button>
        </div>
      </div>
    } @else {
      <div class="resumen" aria-live="polite">
        <h3 class="serif">{{ elegidos().length ? 'Esto es lo que te interesa' : 'No elegiste ningún lugar todavía' }}</h3>
        @if (elegidos().length) {
          <ul class="chips">
            @for (slug of elegidos(); track slug) {
              @if (porSlug(slug); as l) {
                <li>
                  <span>{{ l.nombre }}</span>
                  <button type="button" (click)="elegir.emit({ slug, elegido: false })" [attr.aria-label]="'Quitar ' + l.nombre">
                    <app-icono nombre="cerrar" [tamano]="14" [trazo]="2.4" />
                  </button>
                </li>
              }
            }
          </ul>
        } @else {
          <p>Podés volver a ver los lugares o pedir una propuesta según tus intereses.</p>
        }
        <button type="button" class="volver-mazo" (click)="reiniciar()"><app-icono nombre="actualizar" [tamano]="16" /> Volver a ver los lugares</button>
      </div>
    }
  `,
  styles: `
    /* La tarjeta que sale volando no debe generar scroll horizontal. */
    :host { display: block; overflow-x: clip; overflow-clip-margin: 24px; }
    .mazo { display: grid; justify-items: center; gap: 14px; padding-block: 4px; }
    .progreso { display: flex; width: min(100%, 420px); align-items: center; gap: 12px; color: var(--t60); font-size: 14px; font-weight: 600; }
    .progreso-barra { position: relative; flex: 1; height: 4px; overflow: hidden; border-radius: 2px; background: var(--t14); }
    .progreso-barra span { position: absolute; inset: 0 auto 0 0; background: var(--oxido); transition: width .3s ease; }
    .pila { position: relative; width: min(100%, 420px); height: 520px; margin-bottom: 28px; }
    .tarjeta { position: absolute; inset: 0; overflow: hidden; border-radius: 22px; background: #fff; box-shadow: 0 18px 40px rgba(36, 22, 16, .18); }
    .fondo { transform: translateY(calc(var(--n) * 24px)) scale(calc(1 - var(--n) * .05)); opacity: calc(1 - var(--n) * .3); }
    .fondo img, .fondo app-ilustracion-lugar { width: 100%; height: 62%; object-fit: cover; }
    .frente { z-index: 2; display: flex; flex-direction: column; cursor: grab; touch-action: pan-y; user-select: none; transition: transform .35s cubic-bezier(.2, .9, .3, 1.2); }
    .frente.arrastrando { cursor: grabbing; transition: none; }
    .frente.saliendo { transition: transform 260ms ease-in, opacity 260ms ease-in; opacity: 0; }
    .frente:focus-visible { outline: 3px solid var(--oxido); outline-offset: 4px; }
    .media { position: relative; height: 60%; flex: none; background: var(--arena); }
    .media img, .media app-ilustracion-lugar { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; pointer-events: none; }
    .sello { position: absolute; top: 22px; padding: 6px 14px; border: 3px solid; border-radius: 10px; font: 800 22px/1 var(--sans); letter-spacing: .04em; text-transform: uppercase; background: rgba(255, 255, 255, .85); pointer-events: none; }
    .sello-si { left: 18px; color: #2E7D4F; transform: rotate(-12deg); }
    .sello-no { right: 18px; color: #B5492A; transform: rotate(12deg); }
    .favorito { position: absolute; left: 14px; bottom: 14px; display: inline-flex; align-items: center; gap: 6px; padding: 5px 10px; border-radius: 999px; background: rgba(255, 255, 255, .94); color: #C2412A; font: 700 13px var(--sans); }
    .favorito path { fill: currentColor; }
    .cuerpo { display: flex; min-height: 0; flex: 1; flex-direction: column; gap: 6px; padding: 16px 20px 18px; }
    .donde { display: flex; align-items: center; gap: 4px; color: var(--t60); font-size: 14px; }
    .donde app-icono { color: var(--oxido); }
    h3 { font-size: 26px; font-weight: 600; line-height: 1.1; }
    .descripcion { display: -webkit-box; overflow: hidden; color: #3f3631; font-size: 15px; line-height: 1.45; -webkit-line-clamp: 3; -webkit-box-orient: vertical; }
    .altitud { color: var(--t60); font-size: 14px; }
    .credito { margin-top: auto; color: var(--t60); font-size: 14px; }
    .botones { display: flex; align-items: center; justify-content: center; gap: 18px; }
    .boton-redondo { display: inline-flex; align-items: center; justify-content: center; border: 0; border-radius: 50%; background: #fff; cursor: pointer; box-shadow: 0 8px 22px rgba(36, 22, 16, .16); transition: transform .15s ease, box-shadow .15s ease; }
    .boton-redondo:hover:not(:disabled) { transform: translateY(-2px) scale(1.05); }
    .boton-redondo:active:not(:disabled) { transform: scale(.92); }
    .boton-redondo:disabled { opacity: .4; cursor: not-allowed; }
    .deshacer { width: 48px; height: 48px; color: var(--t60); }
    .mazo-no { width: 68px; height: 68px; color: #B5492A; }
    .mazo-si { width: 76px; height: 76px; background: linear-gradient(140deg, #E2563A, #B5492A); color: #fff; }
    .mazo-si path { fill: currentColor; }
    .saltar { min-height: 44px; padding: 0 6px; border: 0; background: none; color: var(--t60); font: 600 14px var(--sans); text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
    .resumen { display: grid; justify-items: start; gap: 14px; padding: 22px; border-radius: 18px; background: var(--crema); box-shadow: var(--sombra-tarjeta); }
    .resumen h3 { font-size: 24px; }
    .chips { display: flex; flex-wrap: wrap; gap: 8px; margin: 0; padding: 0; list-style: none; }
    .chips li { display: inline-flex; align-items: center; gap: 2px; padding: 4px 4px 4px 12px; border-radius: 999px; background: #fff; box-shadow: 0 2px 6px rgba(36, 22, 16, .08); font-weight: 600; }
    .chips button { display: inline-flex; width: 32px; height: 32px; align-items: center; justify-content: center; border: 0; border-radius: 50%; background: transparent; color: var(--t60); cursor: pointer; }
    .chips button:hover { background: var(--arena); color: var(--tinta); }
    .volver-mazo { display: inline-flex; min-height: 44px; align-items: center; gap: 6px; padding: 0; border: 0; background: none; color: var(--oxido); font: 700 15px var(--sans); cursor: pointer; }
    @media (max-width: 640px) { .pila { height: 480px; } }
    @media (prefers-reduced-motion: reduce) {
      .frente, .frente.saliendo, .boton-redondo, .progreso-barra span { transition: none; }
    }
  `,
})
export class MazoLugaresComponent {
  /** Lugares en el orden en que se muestran (favoritos primero). */
  readonly lugares = input.required<Lugar[]>();
  readonly elegidos = input<string[]>([]);
  readonly favoritos = input<readonly string[]>([]);
  readonly elegir = output<DecisionLugar>();

  private readonly tarjeta = viewChild<ElementRef<HTMLElement>>('tarjeta');
  protected readonly indice = signal(0);
  protected readonly historial = signal<DecisionLugar[]>([]);
  protected readonly dx = signal(0);
  protected readonly arrastrando = signal(false);
  protected readonly saliendo = signal<boolean | null>(null);
  private inicioX = 0;
  private inicioT = 0;
  private puntero: number | null = null;

  protected readonly actual = computed(() => this.lugares()[this.indice()] ?? null);
  protected readonly siguientes = computed(() => this.lugares().slice(this.indice() + 1, this.indice() + 3).reverse());
  protected readonly transformacion = computed(() => {
    const salida = this.saliendo();
    const dx = salida === null ? this.dx() : (salida ? 1 : -1) * 640;
    return `translateX(${dx}px) rotate(${dx / 18}deg)`;
  });
  protected readonly opacidadSi = computed(() => Math.min(Math.max(this.dx() / UMBRAL_PX, 0), 1) || (this.saliendo() === true ? 1 : 0));
  protected readonly opacidadNo = computed(() => Math.min(Math.max(-this.dx() / UMBRAL_PX, 0), 1) || (this.saliendo() === false ? 1 : 0));

  protected foto(l: Lugar) {
    return fotoDeLugar(l);
  }

  protected porSlug(slug: string): Lugar | undefined {
    return this.lugares().find(l => l.slug === slug);
  }

  protected empezar(evento: PointerEvent): void {
    if (this.saliendo() !== null || (evento.pointerType === 'mouse' && evento.button !== 0)) return;
    this.puntero = evento.pointerId;
    this.inicioX = evento.clientX;
    this.inicioT = performance.now();
    this.arrastrando.set(true);
    try {
      (evento.currentTarget as HTMLElement).setPointerCapture?.(evento.pointerId);
    } catch {
      // Sin captura (puntero sintético): el arrastre sigue funcionando dentro de la tarjeta.
    }
  }

  protected mover(evento: PointerEvent): void {
    if (!this.arrastrando() || evento.pointerId !== this.puntero) return;
    this.dx.set(evento.clientX - this.inicioX);
  }

  protected soltar(evento: PointerEvent): void {
    if (!this.arrastrando() || evento.pointerId !== this.puntero) return;
    this.arrastrando.set(false);
    this.puntero = null;
    const dx = this.dx();
    const velocidad = Math.abs(dx) / Math.max(performance.now() - this.inicioT, 1);
    if (Math.abs(dx) > UMBRAL_PX || (Math.abs(dx) > 30 && velocidad > UMBRAL_VELOCIDAD)) {
      this.decidir(dx > 0);
    } else {
      this.dx.set(0);
    }
  }

  protected cancelar(): void {
    this.arrastrando.set(false);
    this.puntero = null;
    this.dx.set(0);
  }

  /** Sale la tarjeta hacia el lado elegido y avanza al siguiente lugar. */
  decidir(elegido: boolean): void {
    const lugar = this.actual();
    if (!lugar || this.saliendo() !== null) return;
    const decision = { slug: lugar.slug, elegido };
    this.elegir.emit(decision);
    this.historial.update(h => [...h, decision]);
    const reducido = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducido) {
      this.avanzar();
      return;
    }
    this.saliendo.set(elegido);
    setTimeout(() => this.avanzar(), SALIDA_MS);
  }

  private avanzar(): void {
    this.saliendo.set(null);
    this.dx.set(0);
    this.indice.update(i => i + 1);
    setTimeout(() => this.tarjeta()?.nativeElement.focus({ preventScroll: true }));
  }

  protected deshacer(): void {
    const ultima = this.historial().at(-1);
    if (!ultima) return;
    this.historial.update(h => h.slice(0, -1));
    if (ultima.elegido) this.elegir.emit({ slug: ultima.slug, elegido: false });
    this.indice.update(i => Math.max(i - 1, 0));
  }

  protected terminar(): void {
    this.indice.set(this.lugares().length);
  }

  protected reiniciar(): void {
    this.indice.set(0);
    this.historial.set([]);
  }
}
