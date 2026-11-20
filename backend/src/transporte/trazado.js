import { obtenerGeometriaRuta } from '../osrm.js';

// Trazado de una línea por el camino entre sus paradas ordenadas.
// Es la geometría del camino (OSRM), no un recorrido confirmado del colectivo.
// Si OSRM falla se devuelve la unión recta y `fuente: 'recto'` para que la UI lo diga.
export async function trazadoLinea(paradas, { obtenerGeometria = obtenerGeometriaRuta } = {}) {
  const ordenadas = paradas
    .filter(p => Number.isFinite(p.lat) && Number.isFinite(p.lng) && Number.isFinite(p.orden_en_linea))
    .sort((a, b) => a.orden_en_linea - b.orden_en_linea);
  const recto = ordenadas.map(p => [p.lat, p.lng]);
  if (recto.length < 2) return { fuente: 'sin-datos', puntos: [] };

  const geometria = await obtenerGeometria(recto);
  return geometria && geometria.length >= 2
    ? { fuente: 'camino', puntos: geometria }
    : { fuente: 'recto', puntos: recto };
}
