import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { distanciaPorRuta, leerPuntos, MAX_PUNTOS_DISTANCIA } from '../src/transporte/distancia.js';
import { obtenerDistanciaRuta } from '../src/osrm.js';

describe('leerPuntos', () => {
  test('lee pares lat,lng separados por punto y coma', () => {
    assert.deepEqual(leerPuntos('-24.2128,-65.2891; -23.5776,-65.3965'), {
      puntos: [[-24.2128, -65.2891], [-23.5776, -65.3965]],
    });
  });

  test('rechaza vacío, un solo punto, coordenadas fuera de rango y texto', () => {
    assert.ok(leerPuntos('').error);
    assert.ok(leerPuntos('-24,-65').error);
    assert.ok(leerPuntos('-24,-65;-95,-65').error);
    assert.ok(leerPuntos('-24,-65;abc,-65').error);
    assert.ok(leerPuntos('-24,-65;-23,-65,3').error);
  });

  test(`limita a ${MAX_PUNTOS_DISTANCIA} puntos`, () => {
    const muchos = Array.from({ length: MAX_PUNTOS_DISTANCIA + 1 }, () => '-24,-65').join(';');
    assert.ok(leerPuntos(muchos).error);
  });
});

describe('distanciaPorRuta', () => {
  test('redondea los metros de OSRM a kilómetros', async () => {
    const r = await distanciaPorRuta([[-24.21, -65.29], [-23.58, -65.39]], { obtenerDistancia: async () => 84_620 });
    assert.deepEqual(r, { fuente: 'osrm', metros: 84_620, km: 85 });
  });

  test('si OSRM no responde no inventa kilómetros', async () => {
    const r = await distanciaPorRuta([[-24.21, -65.29], [-23.58, -65.39]], { obtenerDistancia: async () => null });
    assert.deepEqual(r, { fuente: 'sin-datos', metros: null, km: null });
  });
});

describe('obtenerDistanciaRuta', () => {
  test('pide la ruta en orden lng,lat y devuelve la distancia', async () => {
    let url;
    const metros = await obtenerDistanciaRuta([[-24.5, -65.5], [-23.5, -65.25]], {
      fetchImpl: async u => { url = u; return { ok: true, json: async () => ({ routes: [{ distance: 1234.6 }] }) }; },
    });
    assert.equal(metros, 1235);
    assert.match(url, /-65\.5,-24\.5;-65\.25,-23\.5\?overview=false$/);
  });

  test('error de red o respuesta sin rutas → null', async () => {
    assert.equal(await obtenerDistanciaRuta([[-24.1, -65.1], [-23.1, -65.1]], { fetchImpl: async () => { throw new Error('caído'); } }), null);
    assert.equal(await obtenerDistanciaRuta([[-24.2, -65.1], [-23.2, -65.1]], { fetchImpl: async () => ({ ok: true, json: async () => ({ routes: [] }) }) }), null);
  });
});
