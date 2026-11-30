import { Lugar } from '../catalogo.types';
import { normalizar } from '../editorial/regiones';
import { TrenSolar } from '../transporte.service';
import { UrbanoDetalleLinea, UrbanoLinea, UrbanoParadaCercana } from '../urbano.types';
import { LineaMapa, ParadaLinea } from '../yapa-mapa/yapa-mapa.types';

/** Paradas que la fuente marca como aproximadas: no sirven para decir dónde bajar. */
const PARADA_APROXIMADA = /parada aproximada/i;
export const COLOR_TREN = '#1F6F8B';
export const ID_TREN = 'tren-solar';

export function distanciaM(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const rad = (g: number) => (g * Math.PI) / 180;
  const a = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function formatearDistancia(metros: number): string {
  if (metros < 950) return `${Math.max(50, Math.round(metros / 50) * 50)} m`;
  return `${(metros / 1000).toLocaleString('es-AR', { maximumFractionDigits: 1 })} km`;
}

export interface LineaCercana {
  id: string;
  nombre: string;
  operador: string | null;
  color: string;
  parada: { nombre: string; lat: number; lng: number };
  distanciaM: number;
}

/**
 * Líneas urbanas con alguna parada real cerca del lugar (colejuy), de la más
 * cercana a la más lejana. La distancia es en línea recta, no a pie.
 */
export function lineasCercanas(paradas: readonly UrbanoParadaCercana[], lineas: readonly UrbanoLinea[], maximo = 5): LineaCercana[] {
  const porLinea = new Map<string, UrbanoParadaCercana>();
  for (const p of paradas) {
    if (!p.linea_id || PARADA_APROXIMADA.test(p.name ?? '') || !Number.isFinite(p.distancia_m)) continue;
    const actual = porLinea.get(p.linea_id);
    if (!actual || p.distancia_m < actual.distancia_m) porLinea.set(p.linea_id, p);
  }
  return [...porLinea.values()]
    .sort((a, b) => a.distancia_m - b.distancia_m)
    .slice(0, maximo)
    .map(p => {
      const info = lineas.find(l => l.id === p.linea_id);
      return {
        id: p.linea_id,
        nombre: info?.name ?? p.linea ?? p.linea_id,
        operador: info?.operator ?? null,
        color: colorLinea(info?.color),
        parada: { nombre: p.name, lat: p.lat, lng: p.lng },
        distanciaM: p.distancia_m,
      };
    });
}

/** El amarillo de colejuy no se lee sobre el mapa claro: se oscurece a ocre. */
function colorLinea(color: string | undefined): string {
  if (!color || /^#fde047$/i.test(color)) return '#C98A00';
  return /^#[0-9a-f]{6}$/i.test(color) ? color : '#C98A00';
}

/** Detalle de colejuy (coordenadas [lng, lat]) a línea dibujable, con la parada sugerida resaltada. */
export function lineaUrbanaParaMapa(detalle: UrbanoDetalleLinea, destacada: { lat: number; lng: number } | null): LineaMapa {
  const tramos = (detalle.paths ?? []).map(p => (p.coordinates ?? []).map(([lng, lat]) => [lat, lng] as [number, number]));
  const vistas = new Set<string>();
  const paradas: ParadaLinea[] = [];
  for (const s of detalle.stops ?? detalle.line.stops ?? []) {
    if (PARADA_APROXIMADA.test(s.name ?? '') || !Number.isFinite(s.lat) || !Number.isFinite(s.lng)) continue;
    const clave = `${s.lat.toFixed(4)},${s.lng.toFixed(4)}`;
    if (vistas.has(clave)) continue;
    vistas.add(clave);
    paradas.push({
      nombre: s.name,
      lat: s.lat,
      lng: s.lng,
      destacada: Boolean(destacada && Math.abs(s.lat - destacada.lat) < 1e-6 && Math.abs(s.lng - destacada.lng) < 1e-6),
    });
  }
  return {
    id: detalle.line.id,
    nombre: detalle.line.name ?? detalle.line.id,
    color: colorLinea(detalle.line.color),
    tipo: 'urbano',
    tramos,
    paradas,
  };
}

export function trenParaMapa(tren: TrenSolar, estacionDestacada: string | null = null): LineaMapa {
  return {
    id: ID_TREN,
    nombre: 'Tren Solar de la Quebrada',
    color: COLOR_TREN,
    tipo: 'tren',
    tramos: [tren.trazado],
    paradas: tren.estaciones
      .filter((e): e is { nombre: string; lat: number; lng: number } => Number.isFinite(e.lat) && Number.isFinite(e.lng))
      .map(e => ({ nombre: `Estación ${e.nombre}`, lat: e.lat, lng: e.lng, destacada: e.nombre === estacionDestacada })),
  };
}

/** Estación del Tren Solar más cercana a un punto, si está a menos de `maximoM`. */
export function estacionCercana(tren: TrenSolar | null, lat: number, lng: number, maximoM = 2500): { nombre: string; distanciaM: number } | null {
  if (!tren || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  let mejor: { nombre: string; distanciaM: number } | null = null;
  for (const e of tren.estaciones) {
    if (e.lat === null || e.lng === null) continue;
    const d = distanciaM(lat, lng, e.lat, e.lng);
    if (d <= maximoM && (!mejor || d < mejor.distanciaM)) mejor = { nombre: e.nombre, distanciaM: d };
  }
  return mejor;
}

/**
 * Coincidencia por palabras, sin tildes ni mayúsculas: cada palabra buscada
 * tiene que aparecer en el texto («laguna de yala» encuentra «Lagunas de Yala»).
 */
export function coincideBusqueda(texto: string | null | undefined, busqueda: string): boolean {
  const palabras = normalizar(busqueda).split(/\s+/).filter(Boolean);
  if (!palabras.length) return true;
  const objetivo = normalizar(texto);
  return palabras.every(p => objetivo.includes(p));
}

export interface Sugerencia {
  tipo: 'lugar' | 'localidad';
  valor: string;
  titulo: string;
  detalle: string;
}

/** Sugerencias del buscador: lugares por nombre o localidad y localidades sueltas, sin tildes. */
export function sugerencias(lugares: readonly Lugar[], texto: string, maximo = 7): Sugerencia[] {
  const q = normalizar(texto);
  if (!q) return [];
  const rango = (t: string) => normalizar(t).startsWith(q) ? 0 : coincideBusqueda(t, q) ? 1 : 3;
  const deLugares = lugares
    .map(l => ({ l, rango: Math.min(rango(l.nombre), rango(l.datos_json.localidad ?? '') + 1, coincideBusqueda(`${l.nombre} ${l.datos_json.localidad ?? ''}`, q) ? 2 : 3) }))
    .filter(x => x.rango < 3)
    .sort((a, b) => a.rango - b.rango || a.l.nombre.localeCompare(b.l.nombre, 'es'))
    .map(({ l }) => ({ tipo: 'lugar' as const, valor: l.slug, titulo: l.nombre, detalle: [l.datos_json.localidad, l.zona].filter(Boolean).join(' · ') }));
  const localidades = [...new Set(lugares.map(l => l.datos_json.localidad?.trim()).filter((x): x is string => Boolean(x)))]
    .filter(loc => coincideBusqueda(loc, q))
    .map(loc => ({ tipo: 'localidad' as const, valor: loc, titulo: loc, detalle: `Localidad · ${lugares.filter(l => l.datos_json.localidad?.trim() === loc).length} lugares` }));
  return [...localidades.slice(0, 2), ...deLugares].slice(0, maximo);
}
