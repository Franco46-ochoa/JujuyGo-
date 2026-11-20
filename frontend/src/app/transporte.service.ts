import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../environments/environment';
import { RespuestaComoLlegar, PuntoTransporte } from './como-llegar/como-llegar.types';

export interface TrazadoLinea {
  linea_id: string;
  fuente: 'camino' | 'recto' | 'sin-datos';
  puntos: [number, number][];
}

@Injectable({ providedIn: 'root' })
export class TransporteService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  getParadasRN9(): Observable<PuntoTransporte[]> {
    return this.http.get<PuntoTransporte[]>(`${this.apiUrl}/transporte/paradas`);
  }

  /** Trazado de la línea por el camino entre paradas (`camino`) o unión recta de respaldo (`recto`). */
  getTrazado(linea = 'rn9'): Observable<TrazadoLinea> {
    return this.http.get<TrazadoLinea>(`${this.apiUrl}/transporte/trazado`, { params: { linea } });
  }

  getComoLlegar(
    origen: string,
    destino: string,
    origenGps?: { lat: number; lng: number; precision?: number },
  ): Observable<RespuestaComoLlegar> {
    let params = new HttpParams().set('origen', origen).set('destino', destino);
    if (origenGps) {
      params = params
        .set('origen_lat', origenGps.lat)
        .set('origen_lng', origenGps.lng);
      if (origenGps.precision !== undefined) {
        params = params.set('origen_precision', origenGps.precision);
      }
    }
    return this.http.get<RespuestaComoLlegar>(`${this.apiUrl}/transporte/como-llegar`, { params });
  }
}
