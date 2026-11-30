import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { CatalogoService } from '../catalogo.service';
import { Lugar } from '../catalogo.types';
import { CATEGORIAS, CategoriaId, HEROES, IMPERDIBLES, IMPERDIBLE_DESTACADO } from '../editorial/editorial.data';
import { fotoDeLugar } from '../editorial/fotos';
import { REGIONES, regionEditorial } from '../editorial/regiones';
import { SiteFooterComponent } from '../site-footer/site-footer';
import { SiteHeaderComponent } from '../site-header/site-header';
import { CreditoFotoComponent } from '../ui/credito-foto';
import { IconoComponent } from '../ui/icono';
import { PageHeroComponent } from '../ui/page-hero';
import { ImperdibleCardComponent } from './imperdible-card';

type Estado = 'cargando' | 'listo' | 'error';

export interface Imperdible {
  lugar: Lugar;
  categorias: readonly CategoriaId[];
}

/** Resuelve la selección editorial contra el catálogo: slugs ausentes se omiten, sin duplicados. */
export function resolverImperdibles(lugares: readonly Lugar[]): Imperdible[] {
  const porSlug = new Map(lugares.map(l => [l.slug, l]));
  const vistos = new Set<string>();
  return IMPERDIBLES.flatMap(item => {
    const lugar = porSlug.get(item.slug);
    if (!lugar || vistos.has(item.slug)) return [];
    vistos.add(item.slug);
    return [{ lugar, categorias: item.categorias }];
  });
}

@Component({
  selector: 'app-imperdibles',
  imports: [RouterLink, SiteHeaderComponent, SiteFooterComponent, PageHeroComponent, IconoComponent, ImperdibleCardComponent, CreditoFotoComponent],
  templateUrl: './imperdibles.html',
  styleUrl: './imperdibles.css',
})
export class ImperdiblesPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly catalogo = inject(CatalogoService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly foto = HEROES.imperdibles;
  protected readonly categorias = CATEGORIAS;
  protected readonly regiones = REGIONES;
  protected readonly textoDestacado = IMPERDIBLE_DESTACADO;
  private readonly params = toSignal(this.route.queryParams, { initialValue: {} as Params });
  protected readonly categoria = computed(() => String(this.params()['categoria'] ?? '').trim());
  protected readonly zona = computed(() => String(this.params()['zona'] ?? '').trim());
  protected readonly categoriaDesconocida = computed(() =>
    Boolean(this.categoria()) && !CATEGORIAS.some(c => c.id === this.categoria() && !c.motivoDeshabilitada));
  protected readonly zonaDesconocida = computed(() => Boolean(this.zona()) && !regionEditorial(this.zona()));

  protected readonly lugares = signal<Lugar[]>([]);
  protected readonly estado = signal<Estado>('cargando');

  protected readonly seleccion = computed(() => resolverImperdibles(this.lugares()));
  /** Categoría y región se intersectan; el orden editorial no cambia. */
  protected readonly visibles = computed(() => this.seleccion().filter(i =>
    (!this.categoria() || i.categorias.includes(this.categoria() as CategoriaId)) &&
    (!this.zona() || i.lugar.zona_slug === this.zona())));
  protected readonly destacado = computed(() =>
    this.visibles().find(i => i.lugar.slug === IMPERDIBLE_DESTACADO.slug) ?? null);
  protected readonly fotoDestacado = computed(() => {
    const d = this.destacado();
    return d ? fotoDeLugar(d.lugar) : null;
  });

  constructor() {
    this.cargar();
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

  protected elegirZona(evento: Event): void {
    this.navegar({ zona: (evento.target as HTMLSelectElement).value || null });
  }

  protected limpiar(): void {
    this.navegar({ categoria: null, zona: null });
  }

  private navegar(cambios: Params): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: cambios, queryParamsHandling: 'merge' });
  }
}
