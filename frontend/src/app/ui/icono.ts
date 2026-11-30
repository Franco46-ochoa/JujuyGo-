import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';

/** Íconos de línea de la maqueta (viewBox 24, trazo `currentColor`). Decorativos. */
const ICONOS = {
  flecha: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  'flecha-izq': '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  lupa: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
  pin: '<path d="M12 21s-6.5-6.1-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 14.9 12 21 12 21Z"/><circle cx="12" cy="9.8" r="2.3"/>',
  mapa: '<path d="M3 6.5 8.5 4l7 2.5L21 4v13.5L15.5 20l-7-2.5L3 20Z"/><path d="M8.5 4v13.5M15.5 6.5V20"/>',
  estrella: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9Z"/>',
  cama: '<path d="M3 18V7M3 14h18v4M21 14v-2.5a2.5 2.5 0 0 0-2.5-2.5H10v5"/><circle cx="6.5" cy="11.5" r="1.8"/>',
  ruta: '<circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="6" r="2.2"/><path d="M8.2 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.8"/>',
  colectivo: '<rect x="4" y="3.5" width="16" height="14" rx="2.5"/><path d="M4 11h16M8 17.5V20M16 17.5V20"/><circle cx="8" cy="14.3" r=".9"/><circle cx="16" cy="14.3" r=".9"/>',
  filtro: '<path d="M4 5h16l-6.2 7.4V19l-3.6-1.8v-4.8Z"/>',
  reloj: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  calendario: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  montana: '<path d="m2.5 19 6.2-10 3.6 5.6 2.4-3.6L21.5 19Z"/><path d="m7.2 11.4 1.5 1.1 1.4-1"/>',
  cactus: '<path d="M12 21V5.5a2 2 0 0 1 4 0V21M12 21V5.5a2 2 0 0 0-4 0M8 12H6.5A2.5 2.5 0 0 1 4 9.5V8M16 14h1.5A2.5 2.5 0 0 0 20 11.5V10M5 21h14"/>',
  arbol: '<path d="m12 3 5 6.5h-2.5L18 14h-3l3.5 4.5h-13L9 14H6l3.5-4.5H7Z"/><path d="M12 18.5V21"/>',
  cumbre: '<path d="m2.5 20 7.5-13 3.3 5.4L15 10l6.5 10Z"/>',
  hoja: '<path d="M5 19c0-8.5 5.5-14 15-14 0 9.5-5.5 15-14 15Z"/><path d="M5 19 13 11"/>',
  cultura: '<path d="M3.5 20h17M5 20V10M19 20V10M9.5 20v-6h5v6M3 10l9-6 9 6Z"/>',
  historia: '<path d="M4 20h16M5.5 17h13M7 17V9M12 17V9M17 17V9M4 9h16l-8-5Z"/>',
  aventura: '<path d="m3 20 6.5-11 3 4.5 2.5-3.5L21 20Z"/><path d="M14.5 4.5h3v3h-3zM14.5 4.5V10"/>',
  gastronomia: '<path d="M3.5 12h17a8.5 8.5 0 0 1-17 0ZM8 8.5c0-1.5 1.2-1.5 1.2-3M12 8.5c0-1.5 1.2-1.5 1.2-3M16 8.5c0-1.5 1.2-1.5 1.2-3"/>',
  mas: '<path d="M12 5v14M5 12h14"/>',
  guardar: '<path d="M5 4h11l3 3v13H5Z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>',
  compartir: '<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.2 10.8 7.6-4.1M8.2 13.2l7.6 4.1"/>',
  actualizar: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6"/>',
  cerrar: '<path d="M6 6l12 12M18 6 6 18"/>',
  arriba: '<path d="m6 15 6-6 6 6"/>',
  abajo: '<path d="m6 9 6 6 6-6"/>',
  basura: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  deshacer: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  alerta: '<path d="M12 3.5 21.5 20h-19Z"/><path d="M12 10v4.5M12 17.4v.1"/>',
  persona: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0 1 14 0"/>',
} as const;

export type NombreIcono = keyof typeof ICONOS;

@Component({
  selector: 'app-icono',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'aria-hidden': 'true', '[style.width.px]': 'tamano()', '[style.height.px]': 'tamano()' },
  template: `<svg viewBox="0 0 24 24" [attr.width]="tamano()" [attr.height]="tamano()" fill="none" stroke="currentColor"
    [attr.stroke-width]="trazo()" stroke-linecap="round" stroke-linejoin="round" focusable="false" [innerHTML]="trazos()"></svg>`,
  styles: `:host { display: inline-flex; flex: none; } svg { display: block; }`,
})
export class IconoComponent {
  readonly nombre = input.required<NombreIcono>();
  readonly tamano = input(20);
  readonly trazo = input(1.8);
  private readonly sanitizer = inject(DomSanitizer);
  // Trazos constantes de este archivo (nunca datos de usuario).
  protected readonly trazos = computed(() => this.sanitizer.bypassSecurityTrustHtml(ICONOS[this.nombre()]));
}
