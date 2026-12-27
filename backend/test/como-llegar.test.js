import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import pg from 'pg';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from '../src/index.js';
import { closePool } from '../src/db.js';
import { seed } from '../src/seed.js';
import { urlDescartable, assertDescartable } from './helpers/db.js';

process.env.NODE_ENV = 'test';
const testDbUrl = urlDescartable();
const migrationsDir = join(dirname(fileURLToPath(import.meta.url)), '..', 'migrations');

async function applyMigrations(url) {
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    await client.query(`CREATE TABLE IF NOT EXISTS _migrations (name text PRIMARY KEY, applied_at timestamptz DEFAULT now())`);
    const { rows } = await client.query('SELECT name FROM _migrations');
    const done = new Set(rows.map(r => r.name));
    const files = readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();
    for (const f of files) {
      if (done.has(f)) continue;
      const sql = readFileSync(join(migrationsDir, f), 'utf8');
      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query('INSERT INTO _migrations (name) VALUES ($1)', [f]);
        await client.query('COMMIT');
      } catch (e) {
        await client.query('ROLLBACK');
        throw e;
      }
    }
  } finally {
    await client.end();
  }
}

// Spec 039: los servicios ya vienen de la fuente (dataset autorizado +
// manuales + seed sin conciliar) con procedencia por registro. Para
// cerro-siete-colores la parada de descenso es Purmamarca Pueblo (parada
// distinta del cruce); SSJ→Pueblo no tiene ningún registro confirmado, así que
// la respuesta lo muestra en `pendientes`, nunca en `servicios`.
describe('API Cómo Llegar (Slice 06 + 039)', () => {
  let app;

  before(async () => {
    const pool = new pg.Pool({ connectionString: testDbUrl });
    try {
      await assertDescartable(pool);
    } finally {
      await pool.end();
    }
    await applyMigrations(testDbUrl);
    await seed(testDbUrl);
    app = createApp();
  });

  after(async () => {
    await closePool();
  });

  test('GET /api/transporte/como-llegar desde Terminal a Cerro de los Siete Colores', async () => {
    const res = await request(app).get('/api/transporte/como-llegar?origen=terminal-jjs&destino=cerro-siete-colores&fecha=2026-11-17');
    assert.equal(res.status, 200);
    assert.equal(res.body.tiene_servicio_rn9, true);
    assert.equal(res.body.origen.slug, 'terminal-jjs');
    assert.equal(res.body.destino.slug, 'cerro-siete-colores');

    // R5: parada de descenso es Purmamarca Pueblo (parada distinta del cruce)
    assert.equal(res.body.paradaDestino.slug, 'purmamarca-pueblo');
    assert.equal(res.body.paradaDestino.tipo, 'parada');

    // La parada queda dentro del pueblo: traslado corto a pie, sin inventar km
    assert.ok(res.body.traslado_final, 'Debe incluir traslado final local');
    assert.equal(res.body.traslado_final.distancia_km, 0.7);
    assert.match(res.body.traslado_final.descripcion, /dentro del pueblo/);

    // SSJ→Pueblo: los servicios que el terminal confirma en paradas
    // intermedias llegan confirmados; el resto queda pendiente con motivo.
    assert.ok(res.body.servicios.length > 0, 'Debe listar servicios confirmados');
    for (const s of res.body.servicios) {
      assert.equal(s.cobertura, 'confirmada');
      assert.equal(s.pendiente, null);
      assert.ok(s.fuente && s.fuente.length > 0, 'Cada servicio debe tener fuente declarada');
    }
    assert.ok(res.body.pendientes.length > 0, 'Debe listar servicios pendientes de verificación');
    for (const s of res.body.pendientes) {
      assert.ok(s.hora_salida);
      assert.ok(['dataset', 'seed-sin-conciliar'].includes(s.procedencia));
      assert.equal(s.cobertura, 'pendiente');
      assert.ok(s.pendiente && s.pendiente.motivo);
      assert.notEqual(s.llegada?.estado, 'publicado');
      assert.ok(s.fuente && s.fuente.length > 0, 'Cada servicio debe tener fuente declarada');
    }

    // Polyline y puntos para el mapa
    assert.ok(Array.isArray(res.body.polyline));
    assert.ok(Array.isArray(res.body.puntos));
    assert.ok(res.body.puntos.some(p => p.tipo === 'origen'));
    assert.ok(res.body.puntos.some(p => p.tipo === 'cruce' || p.tipo === 'parada'));
    assert.ok(res.body.puntos.some(p => p.tipo === 'destino'));
  });

  test('GET /api/transporte/como-llegar desde Aeropuerto Jujuy incluye transfer inicial a Terminal', async () => {
    const res = await request(app).get('/api/transporte/como-llegar?origen=aeropuerto-jujuy&destino=cerro-siete-colores');
    assert.equal(res.status, 200);
    assert.equal(res.body.origen.tipo, 'aeropuerto');
    assert.ok(res.body.traslado_inicial, 'Debe incluir traslado inicial desde aeropuerto');
    assert.equal(res.body.traslado_inicial.distancia_km, 33);
    assert.equal(res.body.paradaOrigen.slug, 'terminal-jjs');
    assert.equal(res.body.paradaDestino.slug, 'purmamarca-pueblo');
  });

  test('GET /api/transporte/como-llegar a Salinas Grandes advierte sin servicio directo RN9 y da alternativa honesta', async () => {
    const res = await request(app).get('/api/transporte/como-llegar?origen=terminal-jjs&destino=salinas-grandes');
    assert.equal(res.status, 200);
    assert.equal(res.body.tiene_servicio_rn9, false);
    assert.ok(res.body.motivo_sin_servicio);
    assert.ok(res.body.alternativa_honesta);
    assert.match(res.body.alternativa_honesta, /Cuesta de Lipán|Purmamarca/i);
  });

  test('GET /api/transporte/como-llegar a Yungas (Parque Calilegua) resuelve por la fuente terminal y conserva alternativa_honesta', async () => {
    const res = await request(app).get('/api/transporte/como-llegar?origen=terminal-jjs&destino=parque-nacional-calilegua&fecha=2026-12-29');
    assert.equal(res.status, 200);
    assert.equal(res.body.tiene_servicio_rn9, true);
    assert.equal(res.body.paradaDestino.slug, 'term-libertador-general-san-martin');
    assert.ok(res.body.alternativa_honesta && res.body.alternativa_honesta.trim().length > 0);
    assert.ok(res.body.servicios.length > 0, 'Debe listar servicios del terminal');
    assert.ok(res.body.servicios.every(s => s.procedencia === 'terminal'));
    assert.ok(res.body.servicios.every(s => s.fuente.includes('Terminal')));
  });

  test('GET /api/transporte/como-llegar a Laguna de los Pozuelos y Termas de Caimancito incluye alternativa_honesta no vacía', async () => {
    for (const destino of ['laguna-de-los-pozuelos', 'termas-de-caimancito']) {
      const res = await request(app).get(`/api/transporte/como-llegar?origen=terminal-jjs&destino=${destino}&fecha=2026-12-29`);
      assert.equal(res.status, 200);
      assert.ok(
        typeof res.body.alternativa_honesta === 'string' && res.body.alternativa_honesta.trim().length > 0,
        `${destino} debe traer alternativa_honesta no vacía`,
      );
    }
  });

  test('GET /api/transporte/como-llegar con mismo origen y destino', async () => {
    const res = await request(app).get('/api/transporte/como-llegar?origen=terminal-jjs&destino=terminal-jjs');
    assert.equal(res.status, 200);
    assert.equal(res.body.mismo_punto, true);
  });

  test('GET /api/transporte/como-llegar con destino inexistente responde 404', async () => {
    const res = await request(app).get('/api/transporte/como-llegar?origen=terminal-jjs&destino=inexistente-1234');
    assert.equal(res.status, 404);
  });

  test('GET /api/transporte/como-llegar resuelve el origen GPS y no agrega caminata dentro de 300 m', async () => {
    const res = await request(app).get(
      '/api/transporte/como-llegar?origen=mi-ubicacion&origen_lat=-24.21549&origen_lng=-65.2891&origen_precision=12&destino=cerro-siete-colores'
    );
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.origen, {
      slug: 'mi-ubicacion',
      nombre: 'Tu ubicación',
      tipo: 'punto',
      lat: -24.21549,
      lng: -65.2891,
      precision_m: 12
    });
    assert.equal(res.body.paradaOrigen.slug, 'terminal-jjs');
    assert.equal(res.body.tiene_servicio_rn9, true);
    assert.equal(res.body.traslado_inicial, null);
    assert.ok(res.body.pendientes.length > 0, 'SSJ→Pueblo lista pendientes, nunca confirma');
  });

  test('GET /api/transporte/como-llegar informa caminata aproximada a la parada RN9 cercana', async () => {
    const res = await request(app).get(
      '/api/transporte/como-llegar?origen=mi-ubicacion&origen_lat=-24.217&origen_lng=-65.2891&destino=cerro-siete-colores'
    );
    assert.equal(res.status, 200);
    assert.equal(res.body.paradaOrigen.slug, 'terminal-jjs');
    assert.ok(res.body.traslado_inicial);
    assert.equal(res.body.traslado_inicial.distancia_km, 0.5);
    assert.match(res.body.traslado_inicial.descripcion, /Caminá hacia esa parada/);
    assert.match(res.body.traslado_inicial.duracion_estimada, /min a pie/);
  });

  test('GET /api/transporte/como-llegar conecta por la Terminal cuando el GPS está en el área metropolitana', async () => {
    const res = await request(app).get(
      '/api/transporte/como-llegar?origen=mi-ubicacion&origen_lat=-24.179565&origen_lng=-65.344874&destino=cerro-siete-colores'
    );
    assert.equal(res.status, 200);
    assert.equal(res.body.origen.tipo, 'punto');
    assert.equal(res.body.paradaOrigen.slug, 'terminal-jjs');
    assert.equal(res.body.tiene_servicio_rn9, true);
    assert.equal(res.body.traslado_inicial.tipo, 'urbano-o-remise');
    assert.match(res.body.traslado_inicial.descripcion, /colectivo urbano|Santa Ana|El Urbano/);
    assert.ok(res.body.pendientes.length > 0);
  });

  test('GET /api/transporte/como-llegar no inventa parada RN9 a más de 5 km', async () => {
    const res = await request(app).get(
      '/api/transporte/como-llegar?origen=mi-ubicacion&origen_lat=-24.35&origen_lng=-65.4&destino=cerro-siete-colores'
    );
    assert.equal(res.status, 200);
    assert.equal(res.body.origen.tipo, 'punto');
    assert.equal(res.body.paradaOrigen, null);
    assert.equal(res.body.tiene_servicio_rn9, false);
    assert.match(res.body.motivo_sin_servicio, /menos de 5 km/);
    assert.match(res.body.alternativa_honesta, /colectivo urbano/);
    assert.deepEqual(res.body.servicios, []);
    assert.deepEqual(res.body.pendientes, []);
  });

  test('GET /api/transporte/como-llegar valida coordenadas GPS y conserva el 404 de destino inválido', async () => {
    const sinCoordenadas = await request(app).get(
      '/api/transporte/como-llegar?origen=mi-ubicacion&destino=cerro-siete-colores'
    );
    assert.equal(sinCoordenadas.status, 400);
    assert.match(sinCoordenadas.body.error, /origen_lat y origen_lng válidos/);

    for (const coords of ['origen_lat=NaN&origen_lng=-65.2', 'origen_lat=-24.2&origen_lng=181']) {
      const invalida = await request(app).get(
        `/api/transporte/como-llegar?origen=mi-ubicacion&${coords}&destino=cerro-siete-colores`
      );
      assert.equal(invalida.status, 400);
      assert.ok(invalida.body.error);
    }

    const destinoInvalido = await request(app).get(
      '/api/transporte/como-llegar?origen=mi-ubicacion&origen_lat=-24.2&origen_lng=-65.2&destino=inexistente-1234'
    );
    assert.equal(destinoInvalido.status, 404);
  });
});
