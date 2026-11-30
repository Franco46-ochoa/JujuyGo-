import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter } from 'rxjs';
import { CATEGORIAS } from '../editorial/editorial.data';
import { REGIONES } from '../editorial/regiones';
import { IconoComponent } from '../ui/icono';

interface SubItem {
  etiqueta: string;
  query?: Record<string, string>;
}

interface ItemHeader {
  id: string;
  etiqueta: string;
  ruta: string;
  /** Submenú: el primer ítem siempre lleva a la pestaña completa. */
  sub?: SubItem[];
}

const ITEMS: readonly ItemHeader[] = [
  {
    id: 'zonas',
    etiqueta: 'Zonas',
    ruta: '/zonas',
    sub: [
      { etiqueta: 'Todas las zonas' },
      ...REGIONES.map(r => ({ etiqueta: r.nombre, query: { zona: r.slug } })),
    ],
  },
  { id: 'mapa', etiqueta: 'Mapa', ruta: '/mapas' },
  {
    id: 'imperdibles',
    etiqueta: 'Imperdibles',
    ruta: '/imperdibles',
    sub: [
      { etiqueta: 'Todos los imperdibles' },
      ...CATEGORIAS.filter(c => !c.motivoDeshabilitada).map(c => ({ etiqueta: c.nombre, query: { categoria: c.id } })),
    ],
  },
  {
    id: 'dormir',
    etiqueta: 'Dormir',
    ruta: '/dormir',
    sub: [
      { etiqueta: 'Todos los alojamientos' },
      ...REGIONES.map(r => ({ etiqueta: `En ${r.nombre}`, query: { zona: r.slug } })),
    ],
  },
  { id: 'travesia', etiqueta: 'Travesía', ruta: '/travesia' },
];

const ANCHO_MENU_MOVIL = 900;

@Component({
  imports: [RouterLink, IconoComponent],
  selector: 'app-site-header',
  templateUrl: './site-header.html',
  styleUrl: './site-header.css',
  host: {
    '(window:scroll)': 'alScroll()',
    '(window:resize)': 'alResize()',
    '(document:keydown.escape)': 'alEscape()',
    '(document:click)': 'alClickDocumento($event)',
  },
})
export class SiteHeaderComponent {
  readonly variante = input<'sobre-foto' | 'papel'>('papel');

  private readonly router = inject(Router);
  private readonly documento = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  protected readonly items = ITEMS;
  protected readonly fijada = signal(false);
  protected readonly menuAbierto = signal(false);
  protected readonly submenu = signal<string | null>(null);
  protected readonly urlActual = signal(this.router.url);
  private readonly botonMenu = viewChild<ElementRef<HTMLButtonElement>>('botonMenu');

  constructor() {
    this.router.events
      .pipe(
        filter((evento): evento is NavigationEnd => evento instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(evento => {
        this.urlActual.set(evento.urlAfterRedirects);
        this.submenu.set(null);
        this.cerrarMenu();
      });
    this.destroyRef.onDestroy(() => this.liberarScroll());
    this.alScroll();
  }

  protected alScroll(): void {
    const y = typeof window === 'undefined' ? 0 : window.scrollY;
    const fijada = y > 24;
    if (fijada !== this.fijada()) this.fijada.set(fijada);
  }

  protected alResize(): void {
    if (this.menuAbierto() && window.innerWidth > ANCHO_MENU_MOVIL) this.cerrarMenu();
  }

  protected alEscape(): void {
    const abierto = this.submenu();
    if (abierto) {
      this.submenu.set(null);
      this.host.nativeElement.querySelector<HTMLButtonElement>(`#disparador-${abierto}`)?.focus();
      return;
    }
    if (this.menuAbierto()) this.cerrarMenu(true);
  }

  protected alClickDocumento(evento: MouseEvent): void {
    if (this.submenu() && !(evento.target as HTMLElement | null)?.closest('.desplegable')) this.submenu.set(null);
  }

  protected alternarSubmenu(id: string): void {
    this.submenu.update(actual => actual === id ? null : id);
  }

  /** Desktop: el submenú también se abre al pasar el mouse. */
  protected abrirConHover(id: string, evento: PointerEvent): void {
    if (evento.pointerType === 'mouse') this.submenu.set(id);
  }

  protected cerrarConHover(id: string, evento: PointerEvent): void {
    if (evento.pointerType === 'mouse' && this.submenu() === id) this.submenu.set(null);
  }

  /** Cierra el submenú cuando el foco sale de él con Tab. */
  protected alSalirFoco(id: string, evento: FocusEvent): void {
    const destino = evento.relatedTarget as Node | null;
    const contenedor = evento.currentTarget as HTMLElement;
    if (this.submenu() === id && (!destino || !contenedor.contains(destino))) this.submenu.set(null);
  }

  protected alternarMenu(): void {
    if (this.menuAbierto()) {
      this.cerrarMenu();
    } else {
      this.menuAbierto.set(true);
      this.documento.body.style.overflow = 'hidden';
    }
  }

  protected cerrarMenu(devolverFoco = false): void {
    if (!this.menuAbierto()) return;
    this.menuAbierto.set(false);
    this.liberarScroll();
    if (devolverFoco) this.botonMenu()?.nativeElement.focus();
  }

  protected ariaActual(item: ItemHeader): 'page' | null {
    return this.rutaActual() === item.ruta ? 'page' : null;
  }

  protected ariaBuscar(): 'page' | null {
    return this.rutaActual() === '/explorar' ? 'page' : null;
  }

  private rutaActual(): string {
    return this.urlActual().split(/[?#]/)[0];
  }

  private liberarScroll(): void {
    this.documento.body.style.overflow = '';
  }
}
