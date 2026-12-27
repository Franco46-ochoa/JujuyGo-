import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of, shareReplay } from 'rxjs';
import { RespuestaComoLlegar } from './como-llegar/como-llegar.types';
import { TransporteService } from './transporte.service';

export const ORIGEN_REFERENCIA = 'terminal-jjs';

export interface ResumenAcceso {
  /** `colectivo`: hay salidas confirmadas; `pendiente`: solo sin confirmar; `sin-servicio`: no hay colectivo; `sin-datos`: la consulta falló. */
  modo: 'colectivo' | 'pendiente' | 'sin-servicio' | 'sin-datos';
  texto: string;
  /** Duración del colectivo según la llegada estimada de la fuente; nunca inventada. */
  duracion: string | null;
  trasladoLocal: boolean;
}

export function formatearMinutos(minutos: number): string {
  const h = Math.floor(minutos / 60);
  const m = minutos % 60;
  if (!h) return `~${m} min`;
  return m ? `~${h} h ${m} min` : `~${h} h`;
}

/** Resume la respuesta real de Cómo llegar desde la Terminal de SS. de Jujuy. */
export function resumirAcceso(respuesta: RespuestaComoLlegar): ResumenAcceso {
  if (respuesta.mismo_punto) {
    return { modo: 'colectivo', texto: 'Junto a la Terminal', duracion: null, trasladoLocal: false };
  }
  const r = respuesta;
  const trasladoLocal = Boolean(r.traslado_final && r.traslado_final.tipo !== 'caminata-urbana');
  const confirmado = (r.servicios ?? []).find(s => typeof s.duracion_minutos === 'number' && Number.isFinite(s.duracion_minutos) && s.duracion_minutos > 0);
  if (r.servicios?.length) {
    if (r.tiene_servicio_rn9 === false || Boolean(r.alternativa_honesta?.trim())) {
      const parada = r.paradaDestino?.nombre?.trim();
      return {
        modo: 'colectivo',
        texto: parada ? `Colectivo hasta ${parada} + traslado aparte` : 'Colectivo + traslado aparte',
        duracion: null,
        trasladoLocal: true,
      };
    }
    return {
      modo: 'colectivo',
      texto: trasladoLocal ? 'Colectivo + traslado local' : 'Colectivo',
      duracion: confirmado ? formatearMinutos(confirmado.duracion_minutos!) : null,
      trasladoLocal,
    };
  }
  if (r.pendientes?.length) {
    return { modo: 'pendiente', texto: 'Colectivo sin confirmar', duracion: null, trasladoLocal };
  }
  return { modo: 'sin-servicio', texto: r.tiene_servicio_rn9 === false ? 'Sin colectivo directo' : 'Sin salidas cargadas', duracion: null, trasladoLocal };
}

@Injectable({ providedIn: 'root' })
export class AccesoService {
  private readonly transporte = inject(TransporteService);
  private readonly cache = new Map<string, Observable<ResumenAcceso>>();

  /** Una consulta por destino y sesión; un error no rompe la tarjeta. */
  resumen(slug: string): Observable<ResumenAcceso> {
    let pedido = this.cache.get(slug);
    if (!pedido) {
      pedido = this.transporte.getComoLlegar(ORIGEN_REFERENCIA, slug).pipe(
        map(resumirAcceso),
        catchError(() => of<ResumenAcceso>({ modo: 'sin-datos', texto: 'Consultá Cómo llegar', duracion: null, trasladoLocal: false })),
        shareReplay({ bufferSize: 1, refCount: false }),
      );
      this.cache.set(slug, pedido);
    }
    return pedido;
  }
}
