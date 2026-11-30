import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { catchError, combineLatest, distinctUntilChanged, map, of, switchMap, tap } from 'rxjs';
import { CatalogoService } from '../catalogo.service';
import { Lugar, Zona } from '../catalogo.types';
import { HospedajeService } from '../hospedaje.service';
import { Guia } from '../hospedaje.types';
import { fotoDeLugar } from '../editorial/fotos';
import { REGIONES, regionEditorial } from '../editorial/regiones';
import { SiteFooterComponent } from '../site-footer/site-footer';
import { SiteHeaderComponent } from '../site-header/site-header';
import { IconoComponent } from '../ui/icono';
import { LugarFotoCardComponent } from '../ui/lugar-foto-card';
import { PanelFotoComponent } from '../ui/panel-foto';

/**
 * Mosaico de la maqueta: en cada grupo de cinco, una de las dos últimas
 * tarjetas va ancha (3 + 2). Solo con foto propia: una ilustración a doble
 * ancho queda vacía.
 */
export function esTarjetaAncha(indice: number, lugares: readonly Lugar[]): boolean {
  if (lugares.length <= 4) return false;
  const inicio = Math.floor(indice / 5) * 5;
  const elegida = [inicio + 3, inicio + 4].find(i => lugares[i] && fotoDeLugar(lugares[i]));
  return elegida === indice;
}

const ZONA_INICIAL = 'quebrada';

type Estado = 'cargando' | 'listo' | 'error';

@Component({
  selector: 'app-zonas',
  imports: [RouterLink, SiteHeaderComponent, SiteFooterComponent, PanelFotoComponent, LugarFotoCardComponent, IconoComponent],
  templateUrl: './zonas.html',
  styleUrl: './zonas.css',
})
export class ZonasPage {
  private readonly route = inject(ActivatedRoute);
  private readonly catalogo = inject(CatalogoService);
  private readonly hospedajes = inject(HospedajeService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly regiones = REGIONES;
  protected readonly zonas = signal<Zona[]>([]);
  protected readonly estadoZonas = signal<Estado>('cargando');
  protected readonly lugares = signal<Lugar[]>([]);
  protected readonly estadoLugares = signal<Estado>('cargando');
  protected readonly guias = signal<Guia[]>([]);
  protected readonly estadoGuias = signal<Estado>('cargando');
  protected readonly slug = signal(ZONA_INICIAL);
  private readonly reintentoLugares = signal(0);

  protected readonly region = computed(() => regionEditorial(this.slug()));
  protected readonly zona = computed(() => this.zonas().find(z => z.slug === this.slug()) ?? null);
  /** Slug pedido por URL que no corresponde a ninguna región. */
  protected readonly desconocida = computed(() => !this.region());
  protected readonly localidades = computed(() => {
    const vistas = new Map<string, string>();
    for (const lugar of this.lugares()) {
      const nombre = lugar.datos_json.localidad?.trim();
      if (nombre && !vistas.has(nombre.toLocaleLowerCase('es'))) vistas.set(nombre.toLocaleLowerCase('es'), nombre);
    }
    return [...vistas.values()];
  });
  protected readonly guiasZona = computed(() => this.guias().filter(g => g.zona_slug === this.slug()));

  constructor() {
    this.cargarZonas();
    this.cargarGuias();

    const slugUrl$ = this.route.queryParamMap.pipe(
      map(params => params.get('zona')?.trim() || ZONA_INICIAL),
      distinctUntilChanged(),
      tap(slug => this.slug.set(slug)),
    );
    // switchMap descarta la respuesta de una región anterior si se elige otra.
    combineLatest([slugUrl$, toObservable(this.reintentoLugares)]).pipe(
      switchMap(([slug]) => {
        if (!regionEditorial(slug)) return of<Lugar[] | null>([]);
        this.estadoLugares.set('cargando');
        return this.catalogo.getLugares(slug).pipe(catchError(() => of(null)));
      }),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(lugares => {
      if (lugares === null) {
        this.estadoLugares.set('error');
        return;
      }
      this.lugares.set(lugares);
      this.estadoLugares.set('listo');
    });
  }

  protected cargarZonas(): void {
    this.estadoZonas.set('cargando');
    this.catalogo.getZonas().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: zonas => {
        this.zonas.set(zonas);
        this.estadoZonas.set('listo');
      },
      error: () => this.estadoZonas.set('error'),
    });
  }

  protected cargarGuias(): void {
    this.estadoGuias.set('cargando');
    this.hospedajes.getGuias().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: guias => {
        this.guias.set(guias);
        this.estadoGuias.set('listo');
      },
      error: () => this.estadoGuias.set('error'),
    });
  }

  protected esAncha(indice: number): boolean {
    return esTarjetaAncha(indice, this.lugares());
  }

  protected reintentarLugares(): void {
    this.reintentoLugares.update(n => n + 1);
  }
}
