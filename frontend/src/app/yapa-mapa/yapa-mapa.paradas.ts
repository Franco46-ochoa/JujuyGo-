import { Lugar } from '../catalogo.types';
import { PuntoTransporte } from '../como-llegar/como-llegar.types';
import { coordenadasValidas } from '../como-llegar/urbano-ruteo';
import { ParadaMapa, ParadaSinUbicacion } from './yapa-mapa.types';

export function tieneCoordenadas(punto: { lat: number | null; lng: number | null }): punto is { lat: number; lng: number } {
  return typeof punto.lat === 'number' && typeof punto.lng === 'number' && coordenadasValidas(punto.lat, punto.lng);
}

export function lugaresUbicables(lugares: Lugar[]): Lugar[] {
  return lugares.filter(tieneCoordenadas);
}

/**
 * Separa las paradas del servicio en las que se pueden dibujar y las que no.
 * Una parada sin slug no se dibuja: sin identidad no se puede seleccionar ni
 * distinguir de otra con el mismo nombre (Purmamarca Pueblo / Cruce).
 */
export function paradasParaMapa(puntos: PuntoTransporte[]): { ubicadas: ParadaMapa[]; sinUbicacion: ParadaSinUbicacion[] } {
  const ubicadas: ParadaMapa[] = [];
  const sinUbicacion: ParadaSinUbicacion[] = [];
  const vistas = new Set<string>();

  for (const punto of puntos) {
    if (!punto.slug) {
      sinUbicacion.push({ nombre: punto.nombre, motivo: 'sin-identidad' });
    } else if (!tieneCoordenadas(punto)) {
      sinUbicacion.push({ nombre: punto.nombre, motivo: 'sin-coordenadas' });
    } else if (!vistas.has(punto.slug)) {
      vistas.add(punto.slug);
      ubicadas.push({
        slug: punto.slug,
        nombre: punto.nombre,
        tipo: punto.tipo,
        lat: punto.lat,
        lng: punto.lng,
        orden_en_linea: punto.orden_en_linea,
      });
    }
  }
  return { ubicadas, sinUbicacion };
}

/** Orden de la conexión esquemática; `null` si a alguna parada le falta orden. */
export function ordenConexion(paradas: ParadaMapa[]): ParadaMapa[] | null {
  if (paradas.length < 2 || paradas.some(p => typeof p.orden_en_linea !== 'number')) return null;
  return [...paradas].sort((a, b) => a.orden_en_linea! - b.orden_en_linea!);
}

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escapa texto que Leaflet inserta como HTML (divIcon y popups). */
export function escaparHtml(valor: string | null | undefined): string {
  return (valor ?? '').replace(/[&<>"']/g, c => ESCAPES[c] ?? c);
}
