export interface PuntoTransporte {
  id?: number;
  linea_id?: string;
  nombre: string;
  slug?: string;
  orden_en_linea?: number;
  lat: number | null;
  lng: number | null;
  tipo: string;
  notas?: string | null;
  detalle?: string;
}

export interface EntidadTransporte {
  slug: string;
  nombre: string;
  tipo: string;
  lat: number | null;
  lng: number | null;
  precision_m?: number;
  altitud_m?: number | null;
  descripcion?: string;
  como_llegar?: string;
  localidad?: string | null;
}

export interface EstadoHorario {
  hora: string | null;
  estado: 'publicado' | 'manual-verificado' | 'pendiente-verificacion' | 'estimada' | null;
}

export interface PendienteInfo {
  motivo: string;
  pregunta: string | null;
}

export interface FrecuenciaServicio {
  codigo: number;
  texto: string | null;
}

export interface ServicioTransporte {
  servicio_id: string;
  linea_id: string;
  linea_nombre: string;
  hora_salida: string | null;
  hora_llegada: string | null;
  hora_estimada_llegada: string | null;
  duracion_minutos: number | null;
  duracion_estimada: string | null;
  duracion_aproximada: string | null;
  confianza: 'publicado' | 'estimado' | 'tiempo-real' | string;
  fuente: string;
  frecuencia_dias?: string;
  procedencia?: 'dataset' | 'manual-verificado' | 'seed-sin-conciliar' | 'terminal';
  salida?: EstadoHorario;
  llegada?: EstadoHorario;
  cobertura?: 'confirmada' | 'pendiente';
  pendiente?: PendienteInfo | null;
  frecuencia?: FrecuenciaServicio;
  empresa?: string;
  tipo_servicio?: string;
  destino_final?: string;
}

export interface TrasladoLocal {
  titulo: string;
  tipo: string;
  distancia_km: number | null;
  duracion_estimada: string | null;
  descripcion: string;
}

interface RespuestaTrayecto {
  mismo_punto?: false;
  origen: EntidadTransporte;
  destino: EntidadTransporte;
  paradaOrigen: PuntoTransporte | null;
  paradaDestino: PuntoTransporte | null;
  direccion: string | null;
  tiene_servicio_rn9: boolean;
  motivo_sin_servicio: string | null;
  alternativa_honesta: string | null;
  traslado_inicial: TrasladoLocal | null;
  traslado_final: TrasladoLocal | null;
  servicios: ServicioTransporte[];
  pendientes?: ServicioTransporte[];
  excluidos?: { por_dia: number; por_urbano: number };
  fecha?: string | null;
  fuente?: { ok: boolean; error?: string };
  paradas_tramo: PuntoTransporte[];
  polyline: [number, number][];
  puntos: PuntoTransporte[];
}

export interface RespuestaMismoPunto {
  mismo_punto: true;
  mensaje: string;
  servicios: [];
  puntos: [];
  polyline: [];
}

export type RespuestaComoLlegar = RespuestaTrayecto | RespuestaMismoPunto;

export interface OpcionOrigen {
  slug: string;
  nombre: string;
  grupo: 'terminales' | 'paradas' | 'lugares' | 'ubicacion';
}
