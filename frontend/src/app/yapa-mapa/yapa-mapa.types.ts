import { Lugar } from '../catalogo.types';

export interface MapCluster {
  id: string;
  isCluster: boolean;
  nombre: string;
  localidad?: string;
  zona?: string;
  count: number;
  lat: number;
  lng: number;
  lugares: Lugar[];
}

export interface MapBounds {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}

/** Parada con identidad y coordenadas ya validadas (ver `paradasParaMapa`). */
export interface ParadaMapa {
  slug: string;
  nombre: string;
  tipo: string;
  lat: number;
  lng: number;
  orden_en_linea?: number;
}

/** Parada que llegó del servicio pero no se puede ubicar en el mapa. */
export interface ParadaSinUbicacion {
  nombre: string;
  motivo: 'sin-coordenadas' | 'sin-identidad';
}

export type EstadoTiles = 'disponible' | 'error';

export interface RutaMapaPunto {
  nombre: string;
  tipo: string;
  lat: number;
  lng: number;
}
