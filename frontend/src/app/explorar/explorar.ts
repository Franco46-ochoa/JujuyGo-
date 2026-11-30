import { Component, DestroyRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { CatalogoService } from '../catalogo.service';
import { Lugar } from '../catalogo.types';
import { HEROES } from '../editorial/editorial.data';
import { REGIONES, normalizar, regionEditorial } from '../editorial/regiones';
import { FotosActividadesComponent } from '../fotos-actividades/fotos-actividades';
import { SiteFooterComponent } from '../site-footer/site-footer';
import { SiteHeaderComponent } from '../site-header/site-header';
import { IconoComponent } from '../ui/icono';
import { LugarFotoCardComponent } from '../ui/lugar-foto-card';
import { PageHeroComponent } from '../ui/page-hero';

type Estado = 'cargando' | 'listo' | 'error';

/** Filtrado local por intersección de texto, región y localidad (sin tildes). */
export function filtrarLugares(lugares: readonly Lugar[], q: string, zona: string, localidad: string): Lugar[] {
  const texto = normalizar(q);
  const loc = normalizar(localidad);
  return lugares.filter(l =>
    (!zona || l.zona_slug === zona) &&
    (!loc || normalizar(l.datos_json.localidad) === loc) &&
    (!texto || normalizar(l.nombre).includes(texto) || normalizar(l.datos_json.localidad).includes(texto)
      || normalizar(l.zona).includes(texto)),
  );
}

@Component({
  selector: 'app-explorar',
  imports: [RouterLink, SiteHeaderComponent, SiteFooterComponent, PageHeroComponent, LugarFotoCardComponent, IconoComponent, FotosActividadesComponent],
  templateUrl: './explorar.html',
  styleUrl: './explorar.css',
})
export class ExplorarPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly catalogo = inject(CatalogoService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly foto = HEROES.explorar;
  protected readonly regiones = REGIONES;
  private readonly params = toSignal(this.route.queryParams, { initialValue: {} as Params });
  protected readonly q = computed(() => String(this.params()['q'] ?? '').trim());
  protected readonly zona = computed(() => String(this.params()['zona'] ?? '').trim());
  protected readonly localidad = computed(() => String(this.params()['localidad'] ?? '').trim());
  protected readonly zonaDesconocida = computed(() => Boolean(this.zona()) && !regionEditorial(this.zona()));

  protected readonly lugares = signal<Lugar[]>([]);
  protected readonly estado = signal<Estado>('cargando');
  protected readonly busqueda = signal('');
  private debounce?: ReturnType<typeof setTimeout>;

  /** Localidades reales del catálogo dentro de la región elegida. */
  protected readonly localidades = computed(() => {
    const vistas = new Map<string, string>();
    for (const l of this.lugares()) {
      const nombre = l.datos_json.localidad?.trim();
      if (nombre && (!this.zona() || l.zona_slug === this.zona())) vistas.set(normalizar(nombre), nombre);
    }
    return [...vistas.values()].sort((a, b) => a.localeCompare(b, 'es'));
  });
  protected readonly localidadDesconocida = computed(() =>
    Boolean(this.localidad()) && this.estado() === 'listo'
    && !this.localidades().some(l => normalizar(l) === normalizar(this.localidad())));
  protected readonly resultados = computed(() =>
    this.zonaDesconocida() ? [] : filtrarLugares(this.lugares(), this.q(), this.zona(), this.localidad()));
  protected readonly hayFiltros = computed(() => Boolean(this.q() || this.zona() || this.localidad()));

  constructor() {
    this.cargar();
    // El campo sigue a la URL (Back/Forward) salvo mientras se escribe.
    effect(() => {
      const q = this.q();
      untracked(() => {
        if (normalizar(this.busqueda()) !== normalizar(q)) this.busqueda.set(q);
      });
    });
    this.destroyRef.onDestroy(() => clearTimeout(this.debounce));
  }

  protected cargar(): void {
    this.estado.set('cargando');
    this.catalogo.getLugares().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: lugares => {
        this.lugares.set(lugares);
        this.estado.set('listo');
      },
      error: () => this.estado.set('error'),
    });
  }

  protected escribir(evento: Event): void {
    const valor = (evento.target as HTMLInputElement).value;
    this.busqueda.set(valor);
    clearTimeout(this.debounce);
    this.debounce = setTimeout(() => this.navegar({ q: valor.trim() || null }, true), 250);
  }

  protected enviar(evento: Event): void {
    evento.preventDefault();
    clearTimeout(this.debounce);
    this.navegar({ q: this.busqueda().trim() || null }, true);
  }

  protected elegirZona(evento: Event): void {
    const zona = (evento.target as HTMLSelectElement).value;
    // Al cambiar de región se limpia la localidad incompatible.
    const sigueValida = this.lugares().some(l =>
      l.zona_slug === zona && normalizar(l.datos_json.localidad) === normalizar(this.localidad()));
    this.navegar({ zona: zona || null, localidad: !zona || sigueValida ? this.localidad() || null : null });
  }

  protected elegirLocalidad(evento: Event): void {
    this.navegar({ localidad: (evento.target as HTMLSelectElement).value || null });
  }

  protected limpiar(): void {
    this.busqueda.set('');
    this.navegar({ q: null, zona: null, localidad: null });
  }

  private navegar(cambios: Params, reemplazar = false): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: cambios, queryParamsHandling: 'merge', replaceUrl: reemplazar });
  }
}
