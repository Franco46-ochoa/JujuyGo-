export interface UrbanoMetadata {
  fuente: string;
  actualizado_en: string;
}

export interface UrbanoParada {
  id: string | number;
  name: string;
  lat: number;
  lng: number;
  direction?: string;
  order?: number;
}

export interface UrbanoLinea {
  id: string;
  name?: string;
  number?: string | number;
  company?: string;
  operator?: string | null;
  color?: string;
  stops?: UrbanoParada[];
}

export interface UrbanoRed extends UrbanoMetadata {
  lines: UrbanoLinea[];
}

export interface UrbanoLineas extends UrbanoMetadata {
  lines: UrbanoLinea[];
}

export interface UrbanoGeometria {
  direction: string;
  coordinates: [number, number][];
}

export interface UrbanoDetalleLinea extends UrbanoMetadata {
  line: UrbanoLinea;
  paths: UrbanoGeometria[];
  stops?: UrbanoParada[];
}

export interface UrbanoParadaCercana extends UrbanoParada {
  linea_id: string;
  linea?: string;
  distancia_m: number;
}

export interface UrbanoParadasCercanas extends UrbanoMetadata {
  paradas: UrbanoParadaCercana[];
}

export interface UrbanoColectivo {
  id: string;
  line: string;
  number?: string | number;
  lat: number;
  lng: number;
  speed?: number;
  course?: number;
  moving?: boolean;
  fresh: boolean;
  age: number;
}

export interface UrbanoFlota extends UrbanoMetadata {
  buses: UrbanoColectivo[];
  stale: boolean;
}
