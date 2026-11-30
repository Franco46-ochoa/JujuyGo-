import { obtenerDistanciaRuta } from '../osrm.js';

export const MAX_PUNTOS_DISTANCIA = 25;

// Lee `puntos=lat,lng;lat,lng;...` y valida rango y cantidad. Sin coerción
// de null a 0: un punto inválido invalida el pedido.
export function leerPuntos(texto) {
  if (typeof texto !== 'string' || !texto.trim()) return { error: 'Faltan los puntos (lat,lng;lat,lng).' };
  const partes = texto.split(';').map(p => p.trim()).filter(Boolean);
  if (partes.length < 2) return { error: 'Se necesitan al menos dos puntos.' };
  if (partes.length > MAX_PUNTOS_DISTANCIA) return { error: `Como máximo ${MAX_PUNTOS_DISTANCIA} puntos.` };
  const puntos = [];
  for (const parte of partes) {
    const [lat, lng, ...resto] = parte.split(',').map(Number);
    if (resto.length || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) {
      return { error: `Punto inválido: ${parte}` };
    }
    puntos.push([lat, lng]);
  }
  return { puntos };
}

// Distancia por el camino entre los puntos, en orden. Si OSRM no responde,
// queda `sin-datos`: el resumen de Travesía no muestra kilómetros inventados.
export async function distanciaPorRuta(puntos, { obtenerDistancia = obtenerDistanciaRuta } = {}) {
  const metros = await obtenerDistancia(puntos);
  if (metros === null || metros === undefined) return { fuente: 'sin-datos', metros: null, km: null };
  return { fuente: 'osrm', metros, km: Math.round(metros / 1000) };
}
