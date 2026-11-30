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

/** Parada de una línea dibujada (colectivo urbano o tren). */
export interface ParadaLinea {
  nombre: string;
  lat: number;
  lng: number;
  /** Parada sugerida para bajar (la más cercana al lugar elegido). */
  destacada?: boolean;
}

/** Recorrido completo de una línea con su fuente, para dibujar sobre el mapa. */
export interface LineaMapa {
  id: string;
  nombre: string;
  color: string;
  tipo: 'urbano' | 'tren';
  /** Tramos [lat, lng]; una línea puede tener ida y vuelta. */
  tramos: [number, number][][];
  paradas: ParadaLinea[];
}

export interface RutaMapaPunto {
  nombre: string;
  tipo: string;
  lat: number;
  lng: number;
}
