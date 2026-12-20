import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/index.js';
import {
  buscarCiudad,
  listarCiudades,
  listarEmpresas,
  tarifaPar,
  duracionEstimadaMinutos,
} from '../src/hq.js';

const app = createApp({ pool: {} });

test('lista ciudades y empresas del dataset', () => {
  assert.equal(listarCiudades().length, 18);
  assert.ok(listarEmpresas().length >= 9);
});

test('buscarCiudad acepta id, slug y nombre con/sin acentos', () => {
  assert.equal(buscarCiudad('24').id, 24);
  assert.equal(buscarCiudad('humahuaca').nombre, 'Humahuaca');
  assert.equal(buscarCiudad('San Salvador de Jujuy').id, 10);
  assert.equal(buscarCiudad('Maimara').nombre, 'Maimará');
  assert.equal(buscarCiudad('inexistente'), null);
});

test('tarifaPar urbano usa SUBE y tarifa generica usa faresGeneric', () => {
  assert.equal(tarifaPar(10, 11, 'Línea 36 (Santa Ana)', 'Urbano'), 1920.12);
  const gen = tarifaPar(20, 21, 'Evelia', 'Rápido');
  assert.ok(gen === null || typeof gen === 'number');
});

test('duracionEstimadaMinutos urbano y generico', () => {
  assert.equal(duracionEstimadaMinutos('Urbano', 'Línea 36 (Santa Ana)', 10, 11), 40);
  const d = duracionEstimadaMinutos('Rápido', 'Evelia', 18, 24);
  assert.ok(d === null || d > 0);
});

describe('/api/hq/salidas (spec 039: un solo sentido, con procedencia)', () => {
  test('SSJ→Tilcara martes devuelve solo servicios confirmados ordenados', async () => {
    const res = await request(app).get('/api/hq/salidas?origen=sansalvadordejujuy&destino=tilcara&fecha=2026-11-17&limite=100');
    assert.equal(res.status, 200);
    assert.equal(res.body.total, 23);
    const min = res.body.servicios.map(s => s.salida_minutos);
    assert.deepEqual(min, [...min].sort((a, b) => a - b));
    for (const s of res.body.servicios) {
      assert.equal(s.fuente, 'Horarios Quebrada (horario-quebrada.netlify.app)');
      assert.equal(s.procedencia, 'dataset');
      assert.equal(s.direccion, 'ida');
      assert.ok(s.tarifa_aros === null || typeof s.tarifa_aros === 'number');
    }
  });

  test('filtra por hora de salida y por día', async () => {
    const tarde = await request(app).get('/api/hq/salidas?origen=10&destino=24&desde=18:00&fecha=2026-11-17');
    assert.equal(tarde.status, 200);
    assert.ok(tarde.body.servicios.every(s => s.salida_minutos >= 18 * 60));

    // Sábado: excluye las frecuencias lun–vie (f2)
    const sab = await request(app).get('/api/hq/salidas?origen=10&destino=24&fecha=2026-11-21');
    assert.ok(sab.body.servicios.every(s => s.frecuencia.codigo !== 2));
  });

  test('un solo sentido: Humahuaca→SSJ no mezcla ida con vuelta', async () => {
    const res = await request(app).get('/api/hq/salidas?origen=humahuaca&destino=sansalvadordejujuy&fecha=2026-11-17');
    assert.equal(res.status, 200);
    assert.ok(res.body.servicios.every(s => s.direccion === 'vuelta'));
    const inverso = await request(app).get('/api/hq/salidas?origen=sansalvadordejujuy&destino=humahuaca&fecha=2026-11-17');
    assert.ok(inverso.body.servicios.every(s => s.direccion === 'ida'));
  });

  test('pendientes incluye seed sin conciliar y registros sin cobertura confirmada', async () => {
    const res = await request(app).get('/api/hq/salidas?origen=sansalvadordejujuy&destino=tilcara&fecha=2026-11-17');
    assert.equal(res.status, 200);
    const s0530 = res.body.pendientes.find(s => s.id === 'rn9-ida-0530');
    assert.ok(s0530);
    assert.equal(s0530.procedencia, 'seed-sin-conciliar');
    const h16 = res.body.pendientes.find(s => s.id === 'hq-0016');
    assert.equal(h16.pendiente.motivo, 'parada-intermedia');
  });

  test('valida params y responde error en ciudades inexistentes', async () => {
    const noParams = await request(app).get('/api/hq/salidas');
    assert.equal(noParams.status, 400);
    const badDesde = await request(app).get('/api/hq/salidas?origen=maimara&destino=tilcara&desde=25:00');
    assert.equal(badDesde.status, 400);
    const badFecha = await request(app).get('/api/hq/salidas?origen=maimara&destino=tilcara&fecha=hoy');
    assert.equal(badFecha.status, 400);
    const notFound = await request(app).get('/api/hq/salidas?origen=foo&destino=bar');
    assert.equal(notFound.status, 404);
    const misma = await request(app).get('/api/hq/salidas?origen=tilcara&destino=tilcara');
    assert.equal(misma.status, 404);
  });

  test('maimara→tilcara martes: 0 confirmados, todos pendientes con motivo', async () => {
    const res = await request(app).get('/api/hq/salidas?origen=maimara&destino=tilcara&fecha=2026-11-17');
    assert.equal(res.status, 200);
    assert.equal(res.body.total, 0);
    assert.ok(res.body.pendientes.every(s => s.cobertura === 'pendiente'));
  });

  test('/api/hq/ciudades y /api/hq/empresas responden el catálogo', async () => {
    const ciudades = await request(app).get('/api/hq/ciudades');
    assert.equal(ciudades.status, 200);
    assert.equal(ciudades.body.ciudades.length, 18);
    const empresas = await request(app).get('/api/hq/empresas');
    assert.equal(empresas.status, 200);
  });
});
