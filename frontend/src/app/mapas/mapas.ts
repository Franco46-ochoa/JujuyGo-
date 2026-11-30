import { Location } from '@angular/common';
import { Component, DestroyRef, ElementRef, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { takeUntilDestroyed, toObservable, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { catchError, distinctUntilChanged, forkJoin, map, of, shareReplay, switchMap } from 'rxjs';
import { CatalogoService } from '../catalogo.service';
import { Lugar } from '../catalogo.types';
import { PuntoTransporte } from '../como-llegar/como-llegar.types';
import { fotoDeLugar } from '../editorial/fotos';
import { LIMITE_JUJUY } from '../editorial/limite-jujuy';
import { REGIONES, normalizar, regionEditorial } from '../editorial/regiones';
import { SiteFooterComponent } from '../site-footer/site-footer';
import { SiteHeaderComponent } from '../site-header/site-header';
import { TrazadoLinea, TransporteService, TrenSolar } from '../transporte.service';
import { CreditoFotoComponent } from '../ui/credito-foto';
import { HEROES } from '../editorial/editorial.data';
import { IconoComponent } from '../ui/icono';
import { PageHeroComponent } from '../ui/page-hero';
import { UrbanoService } from '../urbano.service';
import { UrbanoLinea } from '../urbano.types';
import { YapaMapaComponent } from '../yapa-mapa/yapa-mapa.component';
import { lugaresUbicables, ordenConexion, paradasParaMapa } from '../yapa-mapa/yapa-mapa.paradas';
import { EstadoTiles, LineaMapa, ParadaMapa } from '../yapa-mapa/yapa-mapa.types';
import {
  COLOR_TREN,
  LineaCercana,
  Sugerencia,
  coincideBusqueda,
  estacionCercana,
  formatearDistancia,
  lineaUrbanaParaMapa,
  lineasCercanas,
  sugerencias,
  trenParaMapa,
} from './transporte-mapa';

export type Capa = 'lugares' | 'paradas' | 'conexiones' | 'tren' | 'urbanos';
type Estado = 'cargando' | 'listo' | 'error';

const CAPAS: readonly Capa[] = ['lugares', 'paradas', 'conexiones', 'tren', 'urbanos'];
const CAPAS_DEFAULT: readonly Capa[] = ['lugares', 'paradas'];
const ORIGEN_DEFAULT = 'terminal-jjs';
/** Radio para buscar paradas urbanas cerca de un lugar (en línea recta). */
const RADIO_URBANO_M = 3000;

/** Lee `capas` (o el alias viejo `capa`) y descarta valores desconocidos. */
export function leerCapas(params: Params): { capas: Capa[]; invalidas: boolean } {
  const crudo: string | undefined = params['capas'] ?? params['capa'];
  if (!crudo) return { capas: [...CAPAS_DEFAULT], invalidas: false };
  const pedidas = String(crudo).split(',').map(c => c.trim()).filter(Boolean);
  const capas = CAPAS.filter(c => pedidas.includes(c));
  const invalidas = pedidas.some(c => !CAPAS.includes(c as Capa));
  return { capas: capas.length ? capas : [...CAPAS_DEFAULT], invalidas };
}

@Component({
  selector: 'app-mapas',
  imports: [RouterLink, SiteHeaderComponent, SiteFooterComponent, YapaMapaComponent, CreditoFotoComponent, PageHeroComponent, IconoComponent],
  templateUrl: './mapas.html',
  styleUrl: './mapas.css',
})
export class MapasPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  private readonly catalogo = inject(CatalogoService);
  private readonly transporte = inject(TransporteService);
  private readonly urbano = inject(UrbanoService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly mapa = viewChild(YapaMapaComponent);
  private readonly fichaTitulo = viewChild<ElementRef<HTMLElement>>('fichaTitulo');
  private readonly resultadosTitulo = viewChild<ElementRef<HTMLElement>>('resultadosTitulo');
  private readonly campoBusqueda = viewChild<ElementRef<HTMLInputElement>>('campoBusqueda');

  protected readonly regiones = REGIONES;
  protected readonly fotoHero = HEROES.mapas;
  protected readonly limiteJujuy = LIMITE_JUJUY;
  protected readonly colorTren = COLOR_TREN;
  protected readonly formatearDistancia = formatearDistancia;
  private readonly params = toSignal(this.route.queryParams, { initialValue: this.route.snapshot.queryParams });

  protected readonly q = computed(() => String(this.params()['q'] ?? '').trim());
  protected readonly zonaSlug = computed(() => String(this.params()['zona'] ?? '').trim());
  protected readonly lugarSlug = computed(() => String(this.params()['lugar'] ?? '').trim());
  protected readonly vista = computed<'mapa' | 'lista'>(() => this.params()['vista'] === 'lista' ? 'lista' : 'mapa');
  protected readonly capasLeidas = computed(() => leerCapas(this.params()));
  protected readonly capas = computed(() => this.capasLeidas().capas);
  protected readonly zonaDesconocida = computed(() => Boolean(this.zonaSlug()) && !regionEditorial(this.zonaSlug()));

  protected readonly lugares = signal<Lugar[]>([]);
  protected readonly estadoLugares = signal<Estado>('cargando');
  private readonly puntos = signal<PuntoTransporte[]>([]);
  protected readonly estadoParadas = signal<Estado>('cargando');
  protected readonly tiles = signal<EstadoTiles>('disponible');
  protected readonly trazado = signal<TrazadoLinea | null>(null);
  /** Texto del buscador: filtra la lista en el momento, sin navegar. */
  protected readonly busqueda = signal(String(this.route.snapshot.queryParams['q'] ?? '').trim());
  protected readonly sugerenciasAbiertas = signal(false);
  protected readonly indiceSugerencia = signal(-1);
  protected readonly paradaElegida = signal<ParadaMapa | null>(null);
  protected readonly formularioAbierto = signal(false);
  protected readonly origenElegido = signal(ORIGEN_DEFAULT);
  protected readonly destinoElegido = signal('');
  protected readonly errorFormulario = signal('');
  private sincronizarUrl?: ReturnType<typeof setTimeout>;

  /** Tren Solar (estático) y colectivos urbanos de la capital (colejuy, en vivo). */
  protected readonly tren = signal<TrenSolar | null>(null);
  protected readonly lineasUrbanas = signal<UrbanoLinea[]>([]);
  protected readonly estadoLineasUrbanas = signal<Estado | 'sin-pedir'>('sin-pedir');
  protected readonly lineaUrbana = signal<LineaMapa | null>(null);
  protected readonly lineaUrbanaId = signal('');
  protected readonly cargandoLinea = signal(false);
  protected readonly errorLinea = signal('');
  protected readonly cercanas = signal<LineaCercana[]>([]);
  protected readonly estadoCercanas = signal<Estado | 'sin-pedir'>('sin-pedir');
  private readonly lineas$ = this.urbano.getLineas().pipe(map(r => r.lines ?? []), shareReplay({ bufferSize: 1, refCount: false }));

  protected readonly paradas = computed(() => paradasParaMapa(this.puntos()));
  protected readonly paradasSinUbicacion = computed(() =>
    [...new Set(this.paradas().sinUbicacion.map(p => p.nombre))].join(', '));
  protected readonly trazadoPuntos = computed(() => this.trazado()?.fuente === 'camino' ? this.trazado()!.puntos : []);
  protected readonly conexionPorCamino = computed(() => this.trazadoPuntos().length >= 2);
  protected readonly conexionDisponible = computed(() =>
    this.conexionPorCamino() || ordenConexion(this.paradas().ubicadas) !== null);
  /** Paradas con slug: sirven como origen aunque no tengan coordenadas. */
  protected readonly origenes = computed(() => {
    const vistos = new Set<string>();
    return this.puntos().filter(p => p.slug && !vistos.has(p.slug) && vistos.add(p.slug))
      .map(p => ({ slug: p.slug!, nombre: p.nombre }));
  });

  protected readonly resultados = computed(() => {
    const q = this.busqueda();
    const zona = this.zonaSlug();
    return this.lugares().filter(l =>
      (!zona || l.zona_slug === zona) && coincideBusqueda(`${l.nombre} ${l.datos_json.localidad ?? ''}`, q));
  });
  protected readonly listaSugerencias = computed(() => this.sugerenciasAbiertas() ? sugerencias(this.lugares(), this.busqueda()) : []);
  protected readonly lugaresEnMapa = computed(() => this.capas().includes('lugares') ? this.resultados() : []);
  protected readonly paradasEnMapa = computed(() => this.capas().includes('paradas') ? this.paradas().ubicadas : []);
  protected readonly conexion = computed(() => this.capas().includes('paradas') && this.capas().includes('conexiones'));
  protected readonly sinPin = computed(() => {
    const ubicables = new Set(lugaresUbicables(this.resultados()).map(l => l.slug));
    return this.resultados().filter(l => !ubicables.has(l.slug)).length;
  });

  protected readonly lugarElegido = computed(() => this.lugares().find(l => l.slug === this.lugarSlug()) ?? null);
  /** El lugar pedido existe pero los filtros activos lo ocultan. */
  protected readonly elegidoFueraDeFiltro = computed(() => {
    const lugar = this.lugarElegido();
    return Boolean(lugar) && !this.resultados().some(l => l.slug === lugar!.slug);
  });
  protected readonly seleccionVisible = computed(() => this.elegidoFueraDeFiltro() ? null : this.lugarElegido());
  protected readonly elegidoSinPin = computed(() => {
    const lugar = this.seleccionVisible();
    return Boolean(lugar) && !lugaresUbicables([lugar!]).length;
  });
  protected readonly fotoElegida = computed(() => {
    const lugar = this.seleccionVisible();
    return lugar ? fotoDeLugar(lugar) : null;
  });
  protected readonly estacionDelLugar = computed(() => {
    const lugar = this.seleccionVisible();
    return lugar ? estacionCercana(this.tren(), lugar.lat, lugar.lng) : null;
  });
  protected readonly lineasEnMapa = computed<LineaMapa[]>(() => {
    const tren = this.tren();
    return [
      ...(tren && this.capas().includes('tren') ? [trenParaMapa(tren, this.estacionDelLugar()?.nombre ?? null)] : []),
      ...(this.capas().includes('urbanos') && this.lineaUrbana() ? [this.lineaUrbana()!] : []),
    ];
  });

  constructor() {
    this.cargarLugares();
    this.cargarParadas();
    this.cargarTrazado();
    this.transporte.getTrenSolar().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: tren => this.tren.set(tren),
      error: () => this.tren.set(null),
    });

    // El campo de búsqueda sigue a la URL solo en Back/Forward (navegaciones del router).
    effect(() => {
      const q = this.q();
      untracked(() => {
        if (normalizar(this.busqueda()) !== normalizar(q) && !this.sincronizarUrl) this.busqueda.set(q);
      });
    });

    // Normaliza el alias `capa` y valores inválidos sin crear historial.
    effect(() => {
      const params = this.params();
      const { capas, invalidas } = this.capasLeidas();
      if (params['capa'] !== undefined || invalidas || (params['vista'] !== undefined && params['vista'] !== 'lista' && params['vista'] !== 'mapa')) {
        untracked(() => this.navegar({
          capa: null,
          capas: capas.join(','),
          vista: this.vista() === 'lista' ? 'lista' : null,
        }, true));
      }
    });

    // «Hasta» y «Desde» del formulario siguen a la selección de la URL (pin, fila o Back).
    effect(() => {
      const lugar = this.lugarSlug();
      const origen = this.origenUrl();
      untracked(() => {
        if (lugar) this.destinoElegido.set(lugar);
        this.origenElegido.set(origen);
      });
    });

    // Colectivos urbanos con paradas cerca del lugar elegido (se descarta la respuesta vieja).
    toObservable(this.seleccionVisible).pipe(
      distinctUntilChanged((a, b) => a?.slug === b?.slug),
      switchMap(lugar => {
        if (!lugar || !lugaresUbicables([lugar]).length) return of(null);
        this.estadoCercanas.set('cargando');
        return forkJoin([this.urbano.getParadasCercanas(lugar.lat, lugar.lng, RADIO_URBANO_M), this.lineas$]).pipe(
          map(([r, lineas]) => lineasCercanas(r.paradas ?? [], lineas)),
          catchError(() => of('error' as const)),
        );
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(resultado => {
      if (resultado === null) {
        this.cercanas.set([]);
        this.estadoCercanas.set('sin-pedir');
      } else if (resultado === 'error') {
        this.cercanas.set([]);
        this.estadoCercanas.set('error');
      } else {
        this.cercanas.set(resultado);
        this.estadoCercanas.set('listo');
      }
    });

    // La capa de colectivos urbanos necesita la lista de líneas.
    effect(() => {
      if (this.capas().includes('urbanos')) untracked(() => this.cargarLineasUrbanas());
    });

    this.destroyRef.onDestroy(() => clearTimeout(this.sincronizarUrl));
  }

  protected cargarLugares(): void {
    this.estadoLugares.set('cargando');
    this.catalogo.getLugares().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: lugares => {
        this.lugares.set(lugares);
        this.estadoLugares.set('listo');
      },
      error: () => this.estadoLugares.set('error'),
    });
  }

  private cargarTrazado(): void {
    this.transporte.getTrazado().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: trazado => this.trazado.set(trazado),
      error: () => this.trazado.set(null),
    });
  }

  protected cargarParadas(): void {
    this.estadoParadas.set('cargando');
    this.transporte.getParadasRN9().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: puntos => {
        this.puntos.set(puntos);
        this.estadoParadas.set('listo');
        if (!puntos.some(p => p.slug === this.origenElegido())) {
          this.origenElegido.set(puntos.find(p => p.slug)?.slug ?? '');
        }
      },
      error: () => this.estadoParadas.set('error'),
    });
  }

  protected cargarLineasUrbanas(): void {
    if (this.estadoLineasUrbanas() === 'listo' || this.estadoLineasUrbanas() === 'cargando') return;
    this.estadoLineasUrbanas.set('cargando');
    this.lineas$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: lineas => {
        this.lineasUrbanas.set(lineas);
        this.estadoLineasUrbanas.set('listo');
      },
      error: () => this.estadoLineasUrbanas.set('error'),
    });
  }

  // ---------- Buscador ----------

  protected escribirBusqueda(event: Event): void {
    this.busqueda.set((event.target as HTMLInputElement).value);
    this.sugerenciasAbiertas.set(true);
    this.indiceSugerencia.set(-1);
    this.programarUrl();
  }

  /** Refleja `q` en la URL sin navegar (sin recargar resultados ni mover el mapa). */
  private programarUrl(): void {
    clearTimeout(this.sincronizarUrl);
    this.sincronizarUrl = setTimeout(() => {
      this.sincronizarUrl = undefined;
      const arbol = this.router.createUrlTree([], {
        relativeTo: this.route,
        queryParams: { ...this.params(), q: this.busqueda().trim() || null },
      });
      this.location.replaceState(this.router.serializeUrl(arbol));
    }, 400);
  }

  protected teclaBusqueda(event: KeyboardEvent): void {
    const lista = sugerencias(this.lugares(), this.busqueda());
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (!lista.length) return;
      event.preventDefault();
      this.sugerenciasAbiertas.set(true);
      const paso = event.key === 'ArrowDown' ? 1 : -1;
      this.indiceSugerencia.update(i => (i + paso + lista.length) % lista.length);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const elegida = lista[this.indiceSugerencia()];
      if (elegida && this.sugerenciasAbiertas()) this.elegirSugerencia(elegida);
      else this.cerrarSugerencias();
    } else if (event.key === 'Escape') {
      if (this.sugerenciasAbiertas()) {
        event.preventDefault();
        this.cerrarSugerencias();
      }
    }
  }

  protected cerrarSugerencias(): void {
    this.sugerenciasAbiertas.set(false);
    this.indiceSugerencia.set(-1);
  }

  /** Cierra al salir del buscador, salvo que el foco vaya a una sugerencia. */
  protected salirDelBuscador(event: FocusEvent): void {
    const destino = event.relatedTarget as HTMLElement | null;
    if (!destino?.closest('.buscador')) this.cerrarSugerencias();
  }

  protected elegirSugerencia(s: Sugerencia): void {
    this.cerrarSugerencias();
    if (s.tipo === 'localidad') {
      this.busqueda.set(s.valor);
      this.programarUrl();
      return;
    }
    const lugar = this.lugares().find(l => l.slug === s.valor);
    if (!lugar) return;
    this.busqueda.set('');
    clearTimeout(this.sincronizarUrl);
    this.sincronizarUrl = undefined;
    this.seleccionar(lugar);
  }

  protected limpiarBusqueda(): void {
    this.busqueda.set('');
    this.cerrarSugerencias();
    this.programarUrl();
    this.campoBusqueda()?.nativeElement.focus();
  }

  protected idSugerencia(i: number): string {
    return `sugerencia-${i}`;
  }

  // ---------- Filtros y selección ----------

  protected elegirZona(slug: string): void {
    this.navegar({ zona: slug || null });
  }

  protected alternarCapa(capa: Capa, activa: boolean): void {
    const actuales = new Set(this.capas());
    if (activa) actuales.add(capa); else actuales.delete(capa);
    if (capa === 'urbanos' && !activa) {
      this.lineaUrbana.set(null);
      this.lineaUrbanaId.set('');
    }
    const capas = CAPAS.filter(c => actuales.has(c));
    this.navegar({ capas: capas.length ? capas.join(',') : 'lugares' });
  }

  protected elegirVista(vista: 'mapa' | 'lista'): void {
    this.navegar({ vista: vista === 'lista' ? 'lista' : null });
    if (vista === 'mapa') setTimeout(() => this.mapa()?.recalcularTamano());
  }

  protected seleccionar(lugar: Lugar): void {
    this.paradaElegida.set(null);
    this.formularioAbierto.set(false);
    this.navegar({ lugar: lugar.slug });
    setTimeout(() => this.fichaTitulo()?.nativeElement.focus());
  }

  /** Selección desde el mapa: no se mueve el foco del teclado. */
  protected seleccionarDesdeMapa(lugar: Lugar): void {
    this.paradaElegida.set(null);
    this.formularioAbierto.set(false);
    this.navegar({ lugar: lugar.slug });
  }

  protected seleccionarParada(parada: ParadaMapa): void {
    this.paradaElegida.set(parada);
  }

  protected cerrarFicha(): void {
    this.formularioAbierto.set(false);
    this.navegar({ lugar: null });
    setTimeout(() => this.resultadosTitulo()?.nativeElement.focus());
  }

  protected quitarFiltros(): void {
    this.busqueda.set('');
    this.navegar({ q: null, zona: null });
  }

  // ---------- Transporte público ----------

  /** Dibuja una línea urbana (recorrido y paradas de colejuy) y resalta dónde bajar. */
  protected verLineaUrbana(id: string, bajada: { lat: number; lng: number } | null = null): void {
    this.lineaUrbanaId.set(id);
    this.errorLinea.set('');
    if (!id) {
      this.lineaUrbana.set(null);
      return;
    }
    this.cargandoLinea.set(true);
    if (!this.capas().includes('urbanos')) this.alternarCapa('urbanos', true);
    this.urbano.getLinea(id).pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: detalle => {
        if (this.lineaUrbanaId() !== id) return;
        this.lineaUrbana.set(lineaUrbanaParaMapa(detalle, bajada));
        this.cargandoLinea.set(false);
      },
      error: () => {
        this.cargandoLinea.set(false);
        this.lineaUrbana.set(null);
        this.errorLinea.set('No pudimos cargar el recorrido de esa línea. Probá de nuevo en un rato.');
      },
    });
  }

  protected elegirLineaDesdeLista(event: Event): void {
    this.verLineaUrbana((event.target as HTMLSelectElement).value);
  }

  protected verTren(): void {
    if (!this.capas().includes('tren')) this.alternarCapa('tren', true);
  }

  protected nombreLinea(l: UrbanoLinea): string {
    return [l.name ?? l.id, l.operator].filter(Boolean).join(' · ');
  }

  // ---------- Cómo llegar ----------

  protected abrirComoLlegar(lugar: Lugar): void {
    this.destinoElegido.set(lugar.slug);
    const origenUrl = String(this.params()['origen'] ?? '');
    if (origenUrl && this.origenes().some(o => o.slug === origenUrl)) this.origenElegido.set(origenUrl);
    this.errorFormulario.set('');
    this.formularioAbierto.set(true);
  }

  protected cambiarOrigen(event: Event): void {
    this.origenElegido.set((event.target as HTMLSelectElement).value);
  }

  protected cambiarDestino(event: Event): void {
    this.destinoElegido.set((event.target as HTMLSelectElement).value);
  }

  protected consultarComoLlegar(event: Event): void {
    event.preventDefault();
    const destino = this.lugares().find(l => l.slug === this.destinoElegido());
    if (!destino) {
      this.errorFormulario.set('Elegí a qué lugar querés llegar.');
      return;
    }
    if (!this.origenes().some(o => o.slug === this.origenElegido())) {
      this.errorFormulario.set('Elegí desde qué parada salís.');
      return;
    }
    void this.router.navigate(['/como-llegar', destino.slug], { queryParams: { origen: this.origenElegido() } });
  }

  /** Desde/Hasta de la maqueta: enfoca el destino en el mapa y conserva el origen para Cómo llegar. */
  protected buscarEnMapa(event: Event): void {
    event.preventDefault();
    const destino = this.lugares().find(l => l.slug === this.destinoElegido());
    if (!destino) {
      this.errorFormulario.set('Elegí a qué lugar querés llegar.');
      return;
    }
    this.errorFormulario.set('');
    const origen = this.origenes().some(o => o.slug === this.origenElegido()) ? this.origenElegido() : null;
    const fueraDeFiltro = !this.resultados().some(l => l.slug === destino.slug);
    this.paradaElegida.set(null);
    if (fueraDeFiltro) this.busqueda.set('');
    this.navegar({ lugar: destino.slug, origen, ...(fueraDeFiltro ? { q: null, zona: null } : {}) });
    setTimeout(() => this.fichaTitulo()?.nativeElement.focus());
  }

  protected limpiarTodo(): void {
    this.busqueda.set('');
    this.destinoElegido.set('');
    this.origenElegido.set(ORIGEN_DEFAULT);
    this.errorFormulario.set('');
    this.lineaUrbana.set(null);
    this.lineaUrbanaId.set('');
    this.navegar({ q: null, zona: null, lugar: null, origen: null, capas: null });
  }

  protected nombreOrigen(): string {
    return this.origenes().find(o => o.slug === this.origenUrl())?.nombre ?? '';
  }

  protected readonly origenUrl = computed(() => {
    const origen = String(this.params()['origen'] ?? '');
    return this.origenes().some(o => o.slug === origen) ? origen : ORIGEN_DEFAULT;
  });

  protected cambioTiles(estado: EstadoTiles): void {
    this.tiles.set(estado);
  }

  protected capaActiva(capa: Capa): boolean {
    return this.capas().includes(capa);
  }

  /** Navega por query params conservando el texto del buscador (que vive fuera del router). */
  private navegar(cambios: Params, reemplazar = false): void {
    clearTimeout(this.sincronizarUrl);
    this.sincronizarUrl = undefined;
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { q: this.busqueda().trim() || null, ...cambios },
      queryParamsHandling: 'merge',
      replaceUrl: reemplazar,
    });
  }
}
