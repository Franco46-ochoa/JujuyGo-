import { Injectable, computed, signal } from '@angular/core';

const CLAVE = 'jujuygo:favoritos';

function leer(): string[] {
  try {
    const crudo = globalThis.localStorage?.getItem(CLAVE);
    const datos: unknown = crudo ? JSON.parse(crudo) : [];
    return Array.isArray(datos) ? datos.filter((s): s is string => typeof s === 'string') : [];
  } catch {
    return [];
  }
}

/**
 * Lugares marcados con el corazón. Se guardan solo en este navegador
 * (sin cuenta) y Travesía los ofrece primero al elegir qué hacer.
 */
@Injectable({ providedIn: 'root' })
export class FavoritosService {
  private readonly slugs = signal<string[]>(leer());
  readonly lista = this.slugs.asReadonly();
  readonly cantidad = computed(() => this.slugs().length);

  es(slug: string): boolean {
    return this.slugs().includes(slug);
  }

  alternar(slug: string): void {
    this.slugs.update(actuales => actuales.includes(slug) ? actuales.filter(s => s !== slug) : [...actuales, slug]);
    try {
      globalThis.localStorage?.setItem(CLAVE, JSON.stringify(this.slugs()));
    } catch {
      // Sin almacenamiento (modo privado o bloqueado): el favorito vive solo en esta visita.
    }
  }
}
