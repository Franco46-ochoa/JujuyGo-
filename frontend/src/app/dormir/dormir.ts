import { Component, DestroyRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Params, Router, RouterLink } from '@angular/router';
import { HEROES } from '../editorial/editorial.data';
import { REGIONES, normalizar, regionEditorial } from '../editorial/regiones';
import { HospedajeService } from '../hospedaje.service';
import { Hospedaje } from '../hospedaje.types';
import { SiteFooterComponent } from '../site-footer/site-footer';
import { SiteHeaderComponent } from '../site-header/site-header';
import { HospedajeCardComponent, contactoSeguro } from '../ui/hospedaje-card';
import { IconoComponent } from '../ui/icono';
import { PanelFotoComponent } from '../ui/panel-foto';

type Estado = 'cargando' | 'listo' | 'error';
type TipoHospedaje = Hospedaje['tipo'];

export const TIPOS: readonly { id: TipoHospedaje; nombre: string }[] = [
  { id: 'hotel', nombre: 'Hotel' },
  { id: 'hosteria', nombre: 'Hostería' },
  { id: 'posada', nombre: 'Posada' },
  { id: 'refugio', nombre: 'Refugio' },
  { id: 'camping', nombre: 'Camping' },
];

export { contactoSeguro };

export function filtrarHospedajes(lista: readonly Hospedaje[], zona: string, localidad: string, tipo: string): Hospedaje[] {
  const loc = normalizar(localidad);
  return lista.filter(h =>
    (!zona || h.zona_slug === zona) &&
    (!loc || normalizar(h.localidad).includes(loc)) &&
    (!tipo || h.tipo === tipo));
}

@Component({
  selector: 'app-dormir',
  imports: [RouterLink, SiteHeaderComponent, SiteFooterComponent, PanelFotoComponent, HospedajeCardComponent, IconoComponent],
  templateUrl: './dormir.html',
  styleUrl: './dormir.css',
})
export class DormirPage {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly servicio = inject(HospedajeService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly foto = HEROES.dormir;
  protected readonly tipos = TIPOS;
  private readonly params = toSignal(this.route.queryParams, { initialValue: {} as Params });
  protected readonly zona = computed(() => String(this.params()['zona'] ?? '').trim());
  protected readonly localidad = computed(() => String(this.params()['localidad'] ?? '').trim());
  protected readonly tipo = computed(() => String(this.params()['tipo'] ?? '').trim());
  protected readonly region = computed(() => regionEditorial(this.zona()));
  protected readonly filtroInvalido = computed(() =>
    (Boolean(this.zona()) && !this.region()) || (Boolean(this.tipo()) && !TIPOS.some(t => t.id === this.tipo())));

  protected readonly hospedajes = signal<Hospedaje[]>([]);
  protected readonly estado = signal<Estado>('cargando');
  protected readonly textoLocalidad = signal('');
  protected readonly tipoElegido = signal('');

  protected readonly localidades = computed(() =>
    [...new Set(this.hospedajes().filter(h => !this.zona() || h.zona_slug === this.zona()).map(h => h.localidad))]
      .sort((a, b) => a.localeCompare(b, 'es')));
  protected readonly resultados = computed(() =>
    this.filtroInvalido() ? [] : filtrarHospedajes(this.hospedajes(), this.zona(), this.localidad(), this.tipo()));
  protected readonly hayFiltros = computed(() => Boolean(this.zona() || this.localidad() || this.tipo()));

  constructor() {
    this.cargar();
    // Los campos siguen a la URL (Back/Forward y enlaces del header).
    effect(() => {
      const localidad = this.localidad();
      const tipo = this.tipo();
      untracked(() => {
        this.textoLocalidad.set(localidad);
        this.tipoElegido.set(tipo);
      });
    });
  }

  protected cargar(): void {
    this.estado.set('cargando');
    this.servicio.getHospedajes().pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: lista => {
        this.hospedajes.set(lista);
        this.estado.set('listo');
      },
      error: () => this.estado.set('error'),
    });
  }

  protected buscar(evento: Event): void {
    evento.preventDefault();
    this.navegar({ localidad: this.textoLocalidad().trim() || null, tipo: this.tipoElegido() || null });
  }

  protected quitarRegion(): void {
    this.navegar({ zona: null, localidad: null });
  }

  protected quitarLocalidad(): void {
    this.textoLocalidad.set('');
    this.navegar({ localidad: null });
  }

  protected limpiar(): void {
    this.textoLocalidad.set('');
    this.tipoElegido.set('');
    this.navegar({ zona: null, localidad: null, tipo: null });
  }

  protected nombreTipo(tipo: TipoHospedaje): string {
    return TIPOS.find(t => t.id === tipo)?.nombre ?? tipo;
  }

  protected nombreRegion(): string {
    return REGIONES.find(r => r.slug === this.zona())?.nombre ?? this.zona();
  }

  private navegar(cambios: Params): void {
    void this.router.navigate([], { relativeTo: this.route, queryParams: cambios, queryParamsHandling: 'merge' });
  }
}
