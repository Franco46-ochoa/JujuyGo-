export type Interes = 'paisaje' | 'cultura' | 'aventura';
export type Llegada = 'avion' | 'terminal' | 'auto';

export interface EventoTravesia {
  id: string;
  lugar: string;
  hora: string;
  duracion_minutos: number;
  nombre?: string;
  parada?: string | null;
  acceso_local?: string;
  validado?: boolean;
}

export interface DiaTravesia {
  fecha: string;
  origen: string;
  cierre: string;
  hora_inicio: string;
  hora_cierre: string;
  eventos: EventoTravesia[];
  validado?: boolean;
  conflictos?: string[];
  /** Spec 046: día sin eventos. */
  estado?: 'sin-plan';
  /** Spec 046: hay un traslado local sin horario (p. ej. Hornocal). */
  condicional?: boolean;
  motivo_condicional?: string | null;
}

export interface PlanTravesia {
  llegada: Llegada;
  intereses: Interes[];
  dias: DiaTravesia[];
  /** Spec 046: dónde termina el viaje si no es el origen del día 1. */
  termina_en?: string;
}

export interface ConflictoTravesia {
  dia: number;
  tipo: string;
  mensaje: string;
  propuesta: string;
  tramo?: {
    origen: string;
    destino: string;
    desde: string;
    hasta: string;
    etiqueta: string;
  };
}

export interface TramoTravesia {
  dia: number;
  evento_indice?: number;
  origen: string;
  destino: string;
  etiqueta: string;
  servicio_id: string;
  hora_salida: string;
  hora_llegada: string;
  confianza: string;
  fuente: string;
  procedencia?: 'dataset' | 'manual-verificado' | 'seed-sin-conciliar';
}

export interface ResultadoValidacion {
  plan: PlanTravesia;
  validado: boolean;
  tramos: TramoTravesia[];
  conflictos: ConflictoTravesia[];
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
  texto: string;
}

export interface ServicioProximo {
  servicio_id: string;
  linea_nombre?: string;
  hora_salida: string;
  hora_llegada: string | null;
  confianza: string;
  fuente: string;
  duracion_minutos: number | null;
  procedencia?: 'dataset' | 'manual-verificado' | 'seed-sin-conciliar';
  salida?: EstadoHorario;
  llegada?: EstadoHorario;
  cobertura?: 'confirmada' | 'pendiente';
  pendiente?: PendienteInfo | null;
  frecuencia?: FrecuenciaServicio;
  empresa?: string;
  tipo_servicio?: string;
  destino_final?: string;
}

export interface RespuestaProximos {
  origen: { slug: string; nombre: string };
  destino: { slug: string; nombre: string };
  direccion: string;
  servicios: ServicioProximo[];
  pendientes?: ServicioProximo[];
  excluidos?: { por_dia: number; por_urbano: number };
  fecha?: string;
  fuente?: { ok: boolean; error?: string };
}

export interface ParadaTravesia {
  slug: string;
  nombre: string;
  orden_en_linea: number;
}

export interface HorarioParadaTravesia {
  slug: string;
  orden_en_linea: number;
  hora: string;
  confianza: string;
  fuente: string;
}

export interface HorarioTravesia {
  servicio_id: string;
  direccion: 'ida' | 'vuelta';
  paradas: HorarioParadaTravesia[];
}

export interface MargenesTravesia {
  base_minutos: number;
  acceso_local_minutos: number;
  accesos_locales: string[];
}

export interface ContextoTravesia {
  paradas: ParadaTravesia[];
  horarios: HorarioTravesia[];
  margenes: MargenesTravesia;
}

export type TipoYapa = 'localidad' | 'zona' | 'rn9' | 'aclimatacion';

export interface YapaTravesia {
  tipo: TipoYapa;
  lugar_sugerido_slug: string;
  mensaje: string;
  accion: 'agregar-al-dia';
  hora_sugerida?: string;
}
