import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, shareReplay } from 'rxjs';
import { environment } from '../environments/environment';
import { RespuestaComoLlegar, PuntoTransporte } from './como-llegar/como-llegar.types';

export interface TrazadoLinea {
  linea_id: string;
  fuente: 'camino' | 'recto' | 'sin-datos';
  puntos: [number, number][];
}

export interface EstacionTren {
  nombre: string;
  lat: number | null;
  lng: number | null;
}

/** Tren Solar de la Quebrada: estaciones oficiales y vía (OpenStreetMap). Sin horarios. */
export interface TrenSolar {
  fuente_trazado: string;
  fuente_estaciones: string;
  nota: string;
  estaciones: EstacionTren[];
  trazado: [number, number][];
}

export interface DistanciaRuta {
  fuente: 'osrm' | 'sin-datos';
  metros: number | null;
  km: number | null;
}

@Injectable({ providedIn: 'root' })
export class TransporteService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;
  private trenRequest?: Observable<TrenSolar>;

  getParadasRN9(): Observable<PuntoTransporte[]> {
    return this.http.get<PuntoTransporte[]>(`${this.apiUrl}/transporte/paradas`);
  }

  /** Trazado de la línea por el camino entre paradas (`camino`) o unión recta de respaldo (`recto`). */
  getTrazado(linea = 'rn9'): Observable<TrazadoLinea> {
    return this.http.get<TrazadoLinea>(`${this.apiUrl}/transporte/trazado`, { params: { linea } });
  }

  /** Generado por `docs/investigacion/tren-solar/extraer-tren-solar.py`; se sirve como archivo estático. */
  getTrenSolar(): Observable<TrenSolar> {
    this.trenRequest ??= this.http.get<TrenSolar>('/investigacion/tren-solar.json').pipe(shareReplay({ bufferSize: 1, refCount: false }));
    return this.trenRequest;
  }

  /** Distancia por ruta (OSRM) entre puntos en orden; `sin-datos` si no hay respuesta. */
  getDistancia(puntos: [number, number][]): Observable<DistanciaRuta> {
    const texto = puntos.map(([lat, lng]) => `${lat},${lng}`).join(';');
    return this.http.get<DistanciaRuta>(`${this.apiUrl}/transporte/distancia`, { params: { puntos: texto } });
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
