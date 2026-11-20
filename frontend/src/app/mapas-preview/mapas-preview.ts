import { Component, DestroyRef, ElementRef, PLATFORM_ID, afterNextRender, computed, effect, inject, signal, viewChild } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import type * as L from 'leaflet';
import { FotoEditorial } from '../editorial/fotos';
import { FOTO_HERO } from '../fotos-actividades/fotos-actividades.data';
import { REGIONES, normalizar } from '../editorial/regiones';
import { SiteFooterComponent } from '../site-footer/site-footer';
import { SiteHeaderComponent } from '../site-header/site-header';
import { PageHeroComponent } from '../ui/page-hero';
import { escaparHtml } from '../yapa-mapa/yapa-mapa.paradas';

/** Vista previa interna: trazas de investigación (docs/investigacion/terminal-horarios), no verificadas. */
type Fuente = 'anexos' | 'arbus';
interface LineaPreview {
  id: string;
  fuente: Fuente;
  empresa: string;
  linea: string;
  titulo: string;
  region: string;
  seccion?: string;
  paradasTotal: number;
  paradas: { nombre: string; lat?: number; lng?: number }[];
  descartadas: string[];
  sinCoordenada: string[];
  horarios?: string;
  tramos: { recto: boolean; puntos: [number, number][] }[];
}
interface DatosPreview { generado: string; terminal: [number, number]; lineas: LineaPreview[] }

const MENORES = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y', 'e', 'a', 'por', 'en']);
/** Los anexos vienen en mayúsculas: se muestran en tipo oración por palabra. */
export function textoLegible(texto: string): string {
  return texto.replace(/\p{L}+/gu, (palabra, i: number, todo: string) => {
    const p = palabra.toLocaleLowerCase('es');
    const sigla = palabra.length < 2 && (!MENORES.has(p) || todo[i + 1] === '.');
    if (palabra !== palabra.toLocaleUpperCase('es') || sigla) return palabra;
    return i > 0 && MENORES.has(p) ? p : p.charAt(0).toLocaleUpperCase('es') + p.slice(1);
  });
}

/** Clave de parada para Desde/Hasta: une solo las grafías de la capital ("S.S. de Jujuy", "S S DE JUJUY"…). */
export function claveParada(nombre: string): string {
  const n = normalizar(nombre).replace(/[.\s]+$/, '');
  return /^(s\.?\s*s\.?|san salvador)\s*de jujuy$/.test(n) ? 'san salvador de jujuy' : n;
}

/** La línea pasa por `desde` y, si se pide, después por `hasta` (orden de la fuente). */
export function pasaPor(l: Pick<LineaPreview, 'paradas'>, desde: string, hasta: string): boolean {
  const nombres = l.paradas.map(p => claveParada(p.nombre));
  const i = desde ? nombres.indexOf(desde) : 0;
  if (i < 0) return false;
  return !hasta || nombres.indexOf(hasta, i + 1) > i;
}

const COLORES: Record<string, string> = {
  quebrada: '#B5492A', valles: '#2F6690', yungas: '#3D7A4A', puna: '#7A4E8C', otra: '#6B5E55',
};
const PIN_PARADA = `<svg viewBox="0 0 32 40" width="28" height="35" aria-hidden="true"><path d="M16 1C8 1 1.5 7.3 1.5 15.2 1.5 26 16 39 16 39s14.5-13 14.5-23.8C30.5 7.3 24 1 16 1Z" fill="#2E4A3E" stroke="#FFF9F0" stroke-width="2"/><rect x="9.5" y="8" width="13" height="12" rx="2.5" fill="#FFF9F0"/><rect x="11" y="10" width="10" height="4.5" rx="1" fill="#2E4A3E"/><circle cx="12.5" cy="17.5" r="1.1" fill="#2E4A3E"/><circle cx="19.5" cy="17.5" r="1.1" fill="#2E4A3E"/></svg>`;

@Component({
  selector: 'app-mapas-preview',
  imports: [SiteHeaderComponent, SiteFooterComponent, PageHeroComponent],
  templateUrl: './mapas-preview.html',
  styleUrls: ['../mapas/mapas.css', './mapas-preview.css'],
})
export class MapasPreviewPage {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly lienzo = viewChild<ElementRef<HTMLDivElement>>('lienzo');

  protected readonly foto: FotoEditorial = {
    src: FOTO_HERO.src, srcset: FOTO_HERO.srcset, ancho: FOTO_HERO.ancho, alto: FOTO_HERO.alto,
    alt: 'Ruta 52 en la Cuesta de Lipán', autor: FOTO_HERO.autor, licencia: FOTO_HERO.licencia, fuente: FOTO_HERO.fuente,
  };
  protected readonly migas = [{ etiqueta: 'Inicio', ruta: '/' }, { etiqueta: 'Mapa', ruta: '/mapas' }, { etiqueta: 'Líneas' }];
  protected readonly regiones = REGIONES;
  protected readonly legible = textoLegible;
  protected readonly datos = signal<DatosPreview | null>(null);
  protected readonly estado = signal<'cargando' | 'listo' | 'error'>('cargando');
  protected readonly fuentes = signal<ReadonlySet<Fuente>>(new Set(['anexos', 'arbus']));
  protected readonly verParadas = signal(true);
  protected readonly region = signal('');
  protected readonly desde = signal('');
  protected readonly hasta = signal('');
  /** Desde/Hasta se aplican al tocar «Buscar en el mapa», como en la maqueta. */
  private readonly tramo = signal({ desde: '', hasta: '' });
  protected readonly elegidaId = signal<string | null>(null);
  protected readonly vista = signal<'mapa' | 'lista'>('mapa');

  protected readonly localidades = computed(() => {
    const vistas = new Map<string, string>();
    for (const l of this.datos()?.lineas ?? []) {
      for (const p of l.paradas) {
        const clave = claveParada(p.nombre);
        if (clave && !vistas.has(clave)) vistas.set(clave, clave === 'san salvador de jujuy' ? 'San Salvador de Jujuy' : textoLegible(p.nombre));
      }
    }
    return [...vistas].map(([clave, nombre]) => ({ clave, nombre })).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  });
  protected readonly visibles = computed(() => {
    const { desde, hasta } = this.tramo();
    return (this.datos()?.lineas ?? []).filter(l =>
      this.fuentes().has(l.fuente) &&
      (!this.region() || l.region === this.region()) &&
      pasaPor(l, desde, hasta));
  });
  protected readonly tramoActivo = computed(() => Boolean(this.tramo().desde || this.tramo().hasta));
  protected readonly elegida = computed(() => this.datos()?.lineas.find(l => l.id === this.elegidaId()) ?? null);

  private L?: typeof import('leaflet');
  private map?: L.Map;
  private capa?: L.LayerGroup;
  private encuadrado = false;

  constructor() {
    this.cargar();
    afterNextRender(() => void this.iniciarMapa());
    effect(() => {
      this.visibles();
      this.elegidaId();
      this.verParadas();
      this.dibujar();
    });
    this.destroyRef.onDestroy(() => this.map?.remove());
  }

  protected cargar(): void {
    this.estado.set('cargando');
    this.http.get<DatosPreview>('/investigacion/lineas-preview.json').pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: d => { this.datos.set(d); this.estado.set('listo'); },
      error: () => this.estado.set('error'),
    });
  }

  protected alternarFuente(f: Fuente, activa: boolean): void {
    const s = new Set(this.fuentes());
    if (activa) s.add(f); else s.delete(f);
    this.fuentes.set(s);
  }

  protected valor(e: Event): string {
    return (e.target as HTMLSelectElement).value;
  }

  protected buscar(e: Event): void {
    e.preventDefault();
    this.tramo.set({ desde: this.desde(), hasta: this.hasta() });
    this.elegidaId.set(null);
    this.encuadrarVisibles();
  }

  protected limpiar(): void {
    this.desde.set('');
    this.hasta.set('');
    this.region.set('');
    this.fuentes.set(new Set(['anexos', 'arbus']));
    this.verParadas.set(true);
    this.tramo.set({ desde: '', hasta: '' });
    this.elegidaId.set(null);
    this.encuadrarVisibles();
  }

  protected elegir(l: LineaPreview | null): void {
    this.elegidaId.set(l?.id ?? null);
    if (l) this.encuadrar([l]);
  }

  protected elegirVista(v: 'mapa' | 'lista'): void {
    this.vista.set(v);
    if (v === 'mapa') setTimeout(() => this.map?.invalidateSize());
  }

  protected color(l: LineaPreview): string {
    return COLORES[l.region] ?? COLORES['otra'];
  }

  private encuadrarVisibles(): void {
    setTimeout(() => this.encuadrar(this.visibles()));
  }

  private encuadrar(lineas: LineaPreview[]): void {
    if (!this.map || !this.L || !lineas.length) return;
    const b = this.L.latLngBounds(lineas.flatMap(l => l.tramos.flatMap(t => t.puntos)));
    if (b.isValid()) this.map.fitBounds(b, { paddingTopLeft: [40, 64], paddingBottomRight: [40, 40] });
  }

  private async iniciarMapa(): Promise<void> {
    const el = this.lienzo()?.nativeElement;
    if (!this.isBrowser || !el) return;
    const mod = await import('leaflet');
    const L = ((mod as unknown as { default?: typeof mod }).default ?? mod);
    this.L = L;
    this.map = L.map(el, { center: [-23.6, -65.4], zoom: 7, minZoom: 6, scrollWheelZoom: false, preferCanvas: true });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(this.map);
    this.capa = L.layerGroup().addTo(this.map);
    new ResizeObserver(() => this.map?.invalidateSize()).observe(el);
    this.dibujar();
  }

  private pin(L: typeof import('leaflet'), lat: number, lng: number, etiqueta: string): L.Marker {
    return L.marker([lat, lng], {
      icon: L.divIcon({ className: 'pin-parada', html: PIN_PARADA, iconSize: [28, 35], iconAnchor: [14, 34] }),
      keyboard: false,
    }).bindTooltip(escaparHtml(etiqueta), { permanent: true, direction: 'right', offset: [12, -18], className: 'etiqueta-pin' });
  }

  private dibujar(): void {
    const L = this.L, map = this.map, capa = this.capa, datos = this.datos();
    if (!L || !map || !capa || !datos) return;
    capa.clearLayers();
    const elegida = this.elegidaId();
    const lineas = this.visibles();
    const { desde, hasta } = this.tramo();
    const destacados = new Map<string, [number, number, string]>();
    for (const l of lineas) {
      const activa = !elegida || l.id === elegida;
      const color = this.color(l);
      const arbus = l.fuente === 'arbus';
      for (const t of l.tramos) {
        const linea = L.polyline(t.puntos, {
          color, weight: l.id === elegida ? 6 : arbus ? 4.5 : 3,
          opacity: activa ? (arbus ? 0.95 : 0.85) : 0.15,
          dashArray: t.recto ? '6 7' : undefined,
        }).addTo(capa);
        const titulo = textoLegible(l.titulo);
        linea.bindTooltip(escaparHtml(l.linea ? `Línea ${l.linea} · ${titulo}` : titulo), { sticky: true });
        linea.on('click', () => this.elegidaId.set(l.id));
      }
      if (!activa) continue;
      for (const p of l.paradas) {
        if (p.lat === undefined || p.lng === undefined) continue;
        const clave = claveParada(p.nombre);
        // La capital ya está representada por el pin de la Terminal.
        if (clave === 'san salvador de jujuy') continue;
        if ((clave === desde || clave === hasta || l.id === elegida) && !destacados.has(clave)) {
          destacados.set(clave, [p.lat, p.lng, textoLegible(p.nombre)]);
        } else if (this.verParadas()) {
          L.circleMarker([p.lat, p.lng], { radius: 4, color: '#FFF9F0', weight: 1.5, fillColor: color, fillOpacity: 1 })
            .bindTooltip(escaparHtml(textoLegible(p.nombre))).addTo(capa);
        }
      }
    }
    if (elegida) {
      // Con una línea elegida solo se rotulan sus extremos; el resto queda en la ficha.
      const l = this.elegida();
      const conPos = l?.paradas.filter(p => p.lat !== undefined) ?? [];
      const extremos = new Set([conPos[0], conPos[conPos.length - 1]].filter(Boolean).map(p => claveParada(p!.nombre)));
      for (const [clave, [lat, lng, nombre]] of destacados) {
        if (extremos.has(clave) || clave === desde || clave === hasta) this.pin(L, lat, lng, nombre).addTo(capa);
      }
    } else {
      for (const [lat, lng, nombre] of destacados.values()) this.pin(L, lat, lng, nombre).addTo(capa);
    }
    this.pin(L, datos.terminal[0], datos.terminal[1], 'Terminal SSJ').addTo(capa);
    if (!this.encuadrado && lineas.length) {
      this.encuadrado = true;
      this.encuadrar(lineas);
    }
  }
}
