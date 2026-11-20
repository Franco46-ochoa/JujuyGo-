import { Component, DestroyRef, ElementRef, computed, effect, inject, signal, untracked, viewChild } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { CatalogoService } from '../catalogo.service';
import { Lugar } from '../catalogo.types';
import { PuntoTransporte } from '../como-llegar/como-llegar.types';
import { fotoDeLugar } from '../editorial/fotos';
import { REGIONES, normalizar, regionEditorial } from '../editorial/regiones';
import { SiteFooterComponent } from '../site-footer/site-footer';
import { SiteHeaderComponent } from '../site-header/site-header';
import { TrazadoLinea, TransporteService } from '../transporte.service';
import { CreditoFotoComponent } from '../ui/credito-foto';
import { YapaMapaComponent } from '../yapa-mapa/yapa-mapa.component';
import { lugaresUbicables, ordenConexion, paradasParaMapa } from '../yapa-mapa/yapa-mapa.paradas';
import { EstadoTiles, ParadaMapa } from '../yapa-mapa/yapa-mapa.types';

export type Capa = 'lugares' | 'paradas' | 'conexiones';
type Estado = 'cargando' | 'listo' | 'error';

const CAPAS: readonly Capa[] = ['lugares', 'paradas', 'conexiones'];
const CAPAS_DEFAULT: readonly Capa[] = ['lugares', 'paradas'];
const ORIGEN_DEFAULT = 'terminal-jjs';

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
  imports: [RouterLink, SiteHeaderComponent, SiteFooterComponent, YapaMapaComponent, CreditoFotoComponent],
  templateUrl: './mapas.html',
  styleUrl: './mapas.css',
})
export class MapasPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly catalogo = inject(CatalogoService);
  private readonly transporte = inject(TransporteService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly mapa = viewChild(YapaMapaComponent);
  private readonly fichaTitulo = viewChild<ElementRef<HTMLElement>>('fichaTitulo');
  private readonly resultadosTitulo = viewChild<ElementRef<HTMLElement>>('resultadosTitulo');

  protected readonly regiones = REGIONES;
  private readonly params = toSignal(this.route.queryParams, { initialValue: {} as Params });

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
  protected readonly busqueda = signal('');
  protected readonly paradaElegida = signal<ParadaMapa | null>(null);
  protected readonly formularioAbierto = signal(false);
  protected readonly origenElegido = signal(ORIGEN_DEFAULT);
  protected readonly destinoElegido = signal('');
  protected readonly errorFormulario = signal('');
  private debounce?: ReturnType<typeof setTimeout>;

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
    const q = normalizar(this.q());
    const zona = this.zonaSlug();
    return this.lugares().filter(l =>
      (!zona || l.zona_slug === zona) &&
      (!q || normalizar(l.nombre).includes(q) || normalizar(l.datos_json.localidad).includes(q)),
    );
  });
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

  constructor() {
    this.cargarLugares();
    this.cargarParadas();
    this.cargarTrazado();

    // El campo de búsqueda sigue a la URL (Back/Forward) salvo mientras se escribe.
    effect(() => {
      const q = this.q();
      untracked(() => {
        if (normalizar(this.busqueda()) !== normalizar(q)) this.busqueda.set(q);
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

    this.destroyRef.onDestroy(() => clearTimeout(this.debounce));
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

  protected escribirBusqueda(event: Event): void {
    const valor = (event.target as HTMLInputElement).value;
    this.busqueda.set(valor);
    clearTimeout(this.debounce);
    this.debounce = setTimeout(() => this.navegar({ q: valor.trim() || null }, true), 250);
  }

  protected enviarBusqueda(event: Event): void {
    event.preventDefault();
    clearTimeout(this.debounce);
    this.navegar({ q: this.busqueda().trim() || null }, true);
  }

  protected elegirZona(slug: string): void {
    this.navegar({ zona: slug || null });
  }

  protected alternarCapa(capa: Capa, activa: boolean): void {
    const actuales = new Set(this.capas());
    if (activa) actuales.add(capa); else actuales.delete(capa);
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

  protected cambioTiles(estado: EstadoTiles): void {
    this.tiles.set(estado);
  }

  protected capaActiva(capa: Capa): boolean {
    return this.capas().includes(capa);
  }

  private navegar(cambios: Params, reemplazar = false): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: cambios,
      queryParamsHandling: 'merge',
      replaceUrl: reemplazar,
    });
  }
}
