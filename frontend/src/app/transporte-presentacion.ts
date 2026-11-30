import type { PendienteInfo, ServicioTransporte } from './como-llegar/como-llegar.types';

type ServicioPresentable = Pick<
  ServicioTransporte,
  'procedencia' | 'salida' | 'llegada' | 'cobertura'
>;

export interface BadgeServicio {
  texto: string;
  clase: string;
}

export function clasesServicio(servicio: ServicioPresentable): {
  salida: BadgeServicio | null;
  llegada: BadgeServicio | null;
  pendiente: BadgeServicio | null;
} {
  let salida: BadgeServicio | null = null;
  if (servicio.procedencia === 'seed-sin-conciliar') {
    salida = { texto: 'Sin conciliación con la fuente', clase: 'badge-sin-conciliar' };
  } else if (servicio.procedencia === 'manual-verificado') {
    salida = { texto: 'Dato verificado', clase: 'badge-manual' };
  } else if (servicio.procedencia === 'dataset' && servicio.salida?.estado === 'publicado') {
    salida = { texto: 'Salida publicada', clase: 'badge-publicado' };
  }

  return {
    salida,
    llegada: servicio.llegada?.hora
      ? { texto: 'Llegada estimada', clase: 'badge-estimado' }
      : null,
    pendiente: servicio.cobertura === 'pendiente'
      ? { texto: 'Cobertura de parada pendiente', clase: 'badge-pendiente' }
      : null,
  };
}

export function motivoPendiente(pendiente: PendienteInfo | null | undefined, destinoFinal?: string | null): string {
  switch (pendiente?.motivo) {
    case 'destino-final-distinto':
      return destinoFinal
        ? `Sigue hasta ${destinoFinal}; falta confirmar si sube/baja acá`
        : 'Falta confirmar si el servicio sube o baja acá';
    case 'parada-intermedia':
      return 'Pasa por esta localidad; falta confirmar la parada';
    case 'destino-final-ambiguo':
      return 'Destino informado de forma ambigua';
    case 'sentido-ambiguo':
      return 'Sentido del servicio sin confirmar';
    case 'seed-sin-conciliar':
      return 'Sin conciliación con la fuente';
    default:
      return 'Falta confirmar la cobertura de esta parada';
  }
}
