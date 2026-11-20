import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink } from '@angular/router';
import { filter } from 'rxjs';

interface ItemHeader {
  etiqueta: string;
  ruta: string;
  fragmento?: string;
}

const ITEMS: readonly ItemHeader[] = [
  { etiqueta: 'Zonas', ruta: '/zonas' },
  { etiqueta: 'Mapa', ruta: '/mapas' },
  { etiqueta: 'Imperdibles', ruta: '/imperdibles' },
  { etiqueta: 'Dormir', ruta: '/dormir' },
  { etiqueta: 'Travesía', ruta: '/travesia' },
];

const ANCHO_MENU_MOVIL = 900;

@Component({
  imports: [RouterLink],
  selector: 'app-site-header',
  templateUrl: './site-header.html',
  styleUrl: './site-header.css',
  host: {
    '(window:scroll)': 'alScroll()',
    '(window:resize)': 'alResize()',
    '(document:keydown.escape)': 'alEscape()',
  },
})
export class SiteHeaderComponent {
  readonly variante = input<'sobre-foto' | 'papel'>('papel');

  private readonly router = inject(Router);
  private readonly documento = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly items = ITEMS;
  protected readonly fijada = signal(false);
  protected readonly menuAbierto = signal(false);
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
    if (this.menuAbierto()) this.cerrarMenu(true);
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
    const [conQuery, fragmento] = this.urlActual().split('#');
    const ruta = conQuery.split('?')[0];
    const activo = item.fragmento
      ? ruta === item.ruta && fragmento === item.fragmento
      : ruta === item.ruta;
    return activo ? 'page' : null;
  }

  protected ariaRuta(ruta: string): 'page' | null {
    return this.urlActual().split(/[?#]/)[0] === ruta ? 'page' : null;
  }

  private liberarScroll(): void {
    this.documento.body.style.overflow = '';
  }
}
