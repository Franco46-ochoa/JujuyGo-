import { NgTemplateOutlet } from '@angular/common';
import { Component, DestroyRef, ElementRef, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router, RouterLink } from '@angular/router';
import { CatalogoService } from '../catalogo.service';
import { Lugar } from '../catalogo.types';
import { HospedajeService } from '../hospedaje.service';
import { Hospedaje } from '../hospedaje.types';
import { COLLAGE_HOME, DESTACADOS_HOME, DestacadoHome, HEROES, enlaceDestino } from '../editorial/editorial.data';
import { normalizar } from '../editorial/regiones';
import { SiteFooterComponent } from '../site-footer/site-footer';
import { SiteHeaderComponent } from '../site-header/site-header';
import { CreditoFotoComponent } from '../ui/credito-foto';
import { IconoComponent, NombreIcono } from '../ui/icono';
import { RegionsCollageComponent } from '../ui/regions-collage';
import { CONTORNO_JUJUY, CONTORNO_VIEWBOX, PINES_JUJUY } from './contorno-jujuy';

type Estado = 'cargando' | 'listo' | 'error';

interface Acceso {
  titulo: string;
  bajada: string;
  ruta: string;
  icono: NombreIcono;
}

export interface DestacadoResuelto extends DestacadoHome {
  ruta: string[];
  query: Record<string, string>;
}

/** Un destino editorial solo se muestra si corresponde a una entidad real del catálogo. */
export function resolverDestacados(destacados: readonly DestacadoHome[], lugares: readonly Lugar[]): DestacadoResuelto[] {
  const slugs = new Set(lugares.map(l => l.slug));
  const localidades = new Set(lugares.map(l => normalizar(l.datos_json.localidad)).filter(Boolean));
  const zonas = new Set(lugares.map(l => l.zona_slug));
  return destacados
    .filter(d => {
      switch (d.destino.tipo) {
        case 'lugar': return slugs.has(d.destino.slug);
        case 'localidad': return localidades.has(normalizar(d.destino.nombre));
        case 'zona': return zonas.has(d.destino.slug);
      }
    })
    .map(d => ({ ...d, ...enlaceDestino(d.destino) }));
}

export interface BaseDormir {
  localidad: string;
  cantidad: number;
}

export function basesDeHospedajes(lista: readonly Hospedaje[], maximo = 3): BaseDormir[] {
  const conteo = new Map<string, number>();
  for (const h of lista) {
    const localidad = h.localidad?.trim();
    if (localidad) conteo.set(localidad, (conteo.get(localidad) ?? 0) + 1);
  }
  return [...conteo]
    .map(([localidad, cantidad]) => ({ localidad, cantidad }))
    .sort((a, b) => b.cantidad - a.cantidad || a.localidad.localeCompare(b.localidad, 'es'))
    .slice(0, maximo);
}

@Component({
  imports: [NgTemplateOutlet, RouterLink, SiteHeaderComponent, SiteFooterComponent, IconoComponent, RegionsCollageComponent, CreditoFotoComponent],
  selector: 'app-home',
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class HomePage {
  private readonly catalogo = inject(CatalogoService);
  private readonly hospedajes = inject(HospedajeService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly pista = viewChild<ElementRef<HTMLElement>>('pista');
  private readonly campoBusqueda = viewChild<ElementRef<HTMLInputElement>>('campoBusqueda');

  protected readonly fotoHero = HEROES.home;
  protected readonly fotoDormir = HEROES.dormir;
  protected readonly collage = COLLAGE_HOME;
  protected readonly contorno = CONTORNO_JUJUY;
  protected readonly contornoViewBox = CONTORNO_VIEWBOX;
  protected readonly pines = PINES_JUJUY;
  protected readonly nombresPines = PINES_JUJUY.map(p => p.etiqueta).join(', ');

  protected readonly accesos: readonly Acceso[] = [
    { titulo: 'Zonas', bajada: 'Explorá las regiones', ruta: '/zonas', icono: 'pin' },
    { titulo: 'Mapa', bajada: 'Encontrá tu ruta', ruta: '/mapas', icono: 'mapa' },
    { titulo: 'Imperdibles', bajada: 'Lo mejor de Jujuy', ruta: '/imperdibles', icono: 'estrella' },
    { titulo: 'Dormir', bajada: 'Alojamiento con identidad', ruta: '/dormir', icono: 'cama' },
    { titulo: 'Travesía', bajada: 'Armá tu recorrido', ruta: '/travesia', icono: 'ruta' },
  ];

  protected readonly busqueda = signal('');
  protected readonly errorBusqueda = signal('');
  protected readonly lugares = signal<Lugar[]>([]);
  protected readonly estadoCatalogo = signal<Estado>('cargando');
  protected readonly destacados = computed(() => resolverDestacados(DESTACADOS_HOME, this.lugares()));
  /** La cinta de imperdibles avanza sola; se frena con el mouse encima, con foco o fuera de pantalla. */
  protected readonly carruselVisible = signal(false);
  /** Queda en `true` la primera vez que el carrusel entra en pantalla (entrada de tarjetas). */
  protected readonly carruselRevelado = signal(false);
  private readonly movimientoReducido = signal(false);
  protected readonly cintaMovil = computed(() => !this.movimientoReducido() && this.destacados().length > 1);
  private readonly carrusel = viewChild<ElementRef<HTMLElement>>('carrusel');

  /** Localidades con alojamientos cargados (dato real de la base), las que más tienen primero. */
  protected readonly basesDormir = signal<BaseDormir[]>([]);

  constructor() {
    this.cargarCatalogo();
    this.cargarBasesDormir();
    afterNextRender(() => {
      this.movimientoReducido.set(Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches));
      const carrusel = this.carrusel()?.nativeElement;
      if (carrusel && typeof IntersectionObserver !== 'undefined') {
        const observador = new IntersectionObserver(([entrada]) => {
          this.carruselVisible.set(entrada.isIntersecting);
          if (entrada.isIntersecting) this.carruselRevelado.set(true);
        }, { threshold: 0.35 });
        observador.observe(carrusel);
        this.destroyRef.onDestroy(() => observador.disconnect());
      } else {
        this.carruselVisible.set(true);
        this.carruselRevelado.set(true);
      }
    });
  }

  private cargarBasesDormir(): void {
    this.hospedajes.getHospedajes().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: lista => this.basesDormir.set(basesDeHospedajes(lista)),
      error: () => this.basesDormir.set([]),
    });
  }

  protected cargarCatalogo(): void {
    this.estadoCatalogo.set('cargando');
    this.catalogo.getLugares().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: lugares => {
        this.lugares.set(lugares);
        this.estadoCatalogo.set('listo');
      },
      error: () => this.estadoCatalogo.set('error'),
    });
  }

  protected escribir(evento: Event): void {
    this.busqueda.set((evento.target as HTMLInputElement).value);
    if (this.errorBusqueda()) this.errorBusqueda.set('');
  }

  protected buscar(evento: Event): void {
    evento.preventDefault();
    const texto = this.busqueda().trim();
    if (!texto) {
      this.errorBusqueda.set('Escribí un lugar o una localidad');
      this.campoBusqueda()?.nativeElement.focus();
      return;
    }
    void this.router.navigate(['/explorar'], { queryParams: { q: texto } });
  }
}
