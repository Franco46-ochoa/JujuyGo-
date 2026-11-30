import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy, Component, DestroyRef, ElementRef, afterNextRender, computed, inject, input, signal,
} from '@angular/core';
import { FotoEditorial } from '../editorial/fotos';

export const INTERVALO_COLLAGE_MS = 7000;
export const FUNDIDO_COLLAGE_MS = 700;

/**
 * Collage de dos marcos inclinados (spec 049). Cambia un marco por turno cada
 * 7 s con fundido de opacidad; se detiene con pausa manual, hover, foco,
 * pestaña oculta, fuera de viewport o movimiento reducido.
 */
@Component({
  selector: 'app-regions-collage',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(pointerenter)': 'alHover(true, $event)',
    '(pointerleave)': 'alHover(false, $event)',
    '(focusin)': 'alEnfocar($event)',
  },
  template: `
    <div class="marcos" [class.uno]="marcos().length === 1">
      @for (marco of marcos(); track $index; let i = $index) {
        <figure class="marco" [class.marco-b]="i === 1">
          @for (capa of marco.capas; track capa.clave) {
            <img [src]="capa.foto.src" [attr.srcset]="capa.foto.srcset || null" sizes="(max-width: 900px) 46vw, 260px"
              [width]="capa.foto.ancho" [height]="capa.foto.alto" [alt]="capa.vigente ? capa.foto.alt : ''"
              [attr.aria-hidden]="capa.vigente ? null : 'true'" [class.vigente]="capa.vigente" [class.entra]="capa.vigente && marco.cambio"
              loading="lazy" decoding="async">
          }
        </figure>
      }
    </div>
    <div class="pie-collage">
      <p class="creditos">
        @for (foto of visibles(); track foto.src; let ultimo = $last) {
          Foto: {{ foto.autor }} · {{ foto.licencia }} ·
          <a [href]="foto.fuente" target="_blank" rel="noopener noreferrer">original<span class="solo-lector"> de {{ foto.alt }} (se abre en otra pestaña)</span></a>@if (!ultimo) {<span aria-hidden="true"> — </span>}
        }
      </p>
      @if (rota()) {
        <button type="button" class="pausa" (click)="alternarPausa()">{{ pausaManual() ? 'Reanudar fotos' : 'Pausar fotos' }}</button>
      }
    </div>
  `,
  styles: `
    :host { display: block; }
    .marcos { position: relative; height: 100%; min-height: 300px; }
    .marco { position: absolute; top: 4%; left: 0; width: 56%; aspect-ratio: 4 / 5; margin: 0; padding: 8px; background: #fff; box-shadow: 0 14px 30px rgba(36, 22, 16, .22); transform: rotate(-4deg); overflow: hidden; }
    .marco-b { top: 0; left: auto; right: 0; transform: rotate(3deg); }
    .uno .marco { left: 18%; width: 64%; }
    .marco img { position: absolute; inset: 8px; width: calc(100% - 16px); height: calc(100% - 16px); object-fit: cover; }
    /* La foto nueva entra por encima de la anterior: solo se anima la opacidad. */
    .marco img.vigente.entra { animation: fundido ${FUNDIDO_COLLAGE_MS}ms ease-in-out both; }
    @keyframes fundido { from { opacity: 0; } to { opacity: 1; } }
    .pie-collage { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 4px 12px; margin-top: 10px; }
    .creditos { color: var(--t60); font-size: 14px; line-height: 1.4; }
    .creditos a { color: inherit; text-underline-offset: 3px; }
    .pausa { min-height: 44px; padding: 6px 14px; border: 1px solid var(--t30); border-radius: 999px; background: transparent; color: var(--tinta); font: 600 14px var(--sans); cursor: pointer; }
    @media (prefers-reduced-motion: reduce) { .marco img.vigente.entra { animation: none; } }
  `,
})
export class RegionsCollageComponent {
  readonly fotos = input.required<readonly FotoEditorial[]>();

  private readonly documento = inject(DOCUMENT);
  private readonly elemento = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly destroyRef = inject(DestroyRef);

  /** Índice de foto que muestra cada marco. */
  protected readonly indices = signal<[number, number]>([0, 1]);
  /** Marco que cambia en el próximo turno (alternan). */
  private turno = 0;
  protected readonly pausaManual = signal(false);
  protected readonly hover = signal(false);
  private readonly foco = signal(false);
  private readonly oculto = signal(false);
  private readonly fueraDeVista = signal(false);
  private readonly movimientoReducido = signal(false);
  private readonly fallidas = new Set<number>();
  private timer?: ReturnType<typeof setTimeout>;

  private readonly validas = computed(() => this.fotos().filter(Boolean));
  /** Con menos de tres fotos no hay rotación: composición estática sin copias. */
  protected readonly rota = computed(() => this.validas().length >= 3 && !this.movimientoReducido());
  protected readonly detenido = computed(() =>
    !this.rota() || this.pausaManual() || this.hover() || this.foco() || this.oculto() || this.fueraDeVista());

  /** Foto que mostraba cada marco antes del último cambio (queda debajo). */
  private readonly previos = signal<[number | null, number | null]>([null, null]);

  protected readonly marcos = computed(() => {
    const fotos = this.validas();
    const cantidad = Math.min(2, fotos.length);
    return Array.from({ length: cantidad }, (_, m) => {
      const vigente = this.indices()[m] % fotos.length;
      const previo = this.previos()[m];
      // Solo la foto vigente y la anterior: no se precarga la galería.
      const capas = previo === null
        ? [{ clave: vigente, foto: fotos[vigente], vigente: true }]
        : [{ clave: previo, foto: fotos[previo], vigente: false }, { clave: vigente, foto: fotos[vigente], vigente: true }];
      return { capas, cambio: previo !== null };
    });
  });

  protected readonly visibles = computed(() => this.marcos().map(m => m.capas[m.capas.length - 1].foto));

  constructor() {
    afterNextRender(() => {
      const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
      if (media) {
        this.movimientoReducido.set(media.matches);
        const alCambiar = (e: MediaQueryListEvent) => { this.movimientoReducido.set(e.matches); this.programar(); };
        media.addEventListener?.('change', alCambiar);
        this.destroyRef.onDestroy(() => media.removeEventListener?.('change', alCambiar));
      }
      const alVisibilidad = () => { this.oculto.set(this.documento.visibilityState === 'hidden'); this.programar(); };
      this.documento.addEventListener('visibilitychange', alVisibilidad);
      this.destroyRef.onDestroy(() => this.documento.removeEventListener('visibilitychange', alVisibilidad));
      if (typeof IntersectionObserver !== 'undefined') {
        const observador = new IntersectionObserver(([entrada]) => {
          this.fueraDeVista.set(!entrada.isIntersecting);
          this.programar();
        });
        observador.observe(this.elemento.nativeElement);
        this.destroyRef.onDestroy(() => observador.disconnect());
      }
      this.programar();
    });
    this.destroyRef.onDestroy(() => clearTimeout(this.timer));
  }

  protected alternarPausa(): void {
    const reanudar = this.pausaManual();
    this.pausaManual.set(!reanudar);
    // «Reanudar» funciona aunque el botón conserve el foco y el mouse esté encima.
    if (reanudar) {
      this.foco.set(false);
      this.hover.set(false);
    }
    this.programar();
  }

  protected alHover(dentro: boolean, evento: PointerEvent): void {
    if (evento.pointerType !== 'mouse') return;
    // El hover sobre el botón no bloquea su propia acción de reanudar.
    this.hover.set(dentro && !(evento.target as HTMLElement).closest?.('.pausa'));
    this.programar();
  }

  /** Foco en foto/crédito: queda en pausa hasta «Reanudar fotos». */
  protected alEnfocar(evento: FocusEvent): void {
    if ((evento.target as HTMLElement).classList.contains('pausa')) return;
    this.foco.set(true);
    if (this.rota()) this.pausaManual.set(true);
    this.programar();
  }

  private programar(): void {
    clearTimeout(this.timer);
    if (this.detenido()) return;
    this.timer = setTimeout(() => void this.avanzar(), INTERVALO_COLLAGE_MS);
  }

  private async avanzar(): Promise<void> {
    const fotos = this.validas();
    const actuales = this.indices();
    const marco = this.turno;
    let siguiente = Math.max(...actuales) + 1;
    // Salta fotos fallidas y las que ya muestra el otro marco: nunca dos copias.
    for (let intentos = 0; intentos < fotos.length; intentos++, siguiente++) {
      const i = siguiente % fotos.length;
      if (this.fallidas.has(i) || actuales.includes(i)) continue;
      const ok = await this.decodificar(fotos[i]);
      if (this.detenido()) return;
      if (!ok) { this.fallidas.add(i); continue; }
      const nuevos: [number, number] = [...actuales];
      nuevos[marco] = i;
      const previos: [number | null, number | null] = [null, null];
      previos[marco] = actuales[marco];
      this.previos.set(previos);
      this.indices.set(nuevos);
      this.turno = 1 - marco;
      break;
    }
    this.programar();
  }

  private decodificar(foto: FotoEditorial): Promise<boolean> {
    if (typeof Image === 'undefined') return Promise.resolve(true);
    const img = new Image();
    img.src = foto.src;
    if (typeof img.decode !== 'function') return Promise.resolve(true);
    return img.decode().then(() => true, () => false);
  }
}
