import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { trazadoLinea } from '../src/transporte/trazado.js';

const paradas = [
  { orden_en_linea: 3, lat: -23.58, lng: -65.39 },
  { orden_en_linea: 1, lat: -24.21, lng: -65.29 },
  { orden_en_linea: 2, lat: -23.74, lng: -65.49 },
  { orden_en_linea: 4, lat: null, lng: null },
];

describe('trazadoLinea', () => {
  test('pide el camino con las paradas ubicadas en orden de línea', async () => {
    let pedido;
    const r = await trazadoLinea(paradas, {
      obtenerGeometria: async puntos => { pedido = puntos; return [[-24.21, -65.29], [-24, -65.3], [-23.58, -65.39]]; },
    });
    assert.deepEqual(pedido, [[-24.21, -65.29], [-23.74, -65.49], [-23.58, -65.39]]);
    assert.equal(r.fuente, 'camino');
    assert.equal(r.puntos.length, 3);
  });

  test('si OSRM no responde, devuelve la unión recta marcada como tal', async () => {
    const r = await trazadoLinea(paradas, { obtenerGeometria: async () => null });
    assert.equal(r.fuente, 'recto');
    assert.deepEqual(r.puntos, [[-24.21, -65.29], [-23.74, -65.49], [-23.58, -65.39]]);
  });

  test('con menos de dos paradas ubicadas no inventa trazado', async () => {
    const r = await trazadoLinea([paradas[0], paradas[3]], { obtenerGeometria: async () => { throw new Error('no debería llamarse'); } });
    assert.deepEqual(r, { fuente: 'sin-datos', puntos: [] });
  });
});
