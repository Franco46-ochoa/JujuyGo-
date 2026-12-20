import { test, before, after, describe } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import pg from 'pg';
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp } from '../src/index.js';
import { getPool, closePool, query } from '../src/db.js';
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

// Spec 039: /transporte/proximos y /como-llegar ya no leen la tabla `horario`
// del seed; leen la fuente (dataset autorizado + manuales + seed sin
// conciliar). La tabla y el seed siguen intactos (los tests de DB de abajo
// los siguen comprobando), pero las respuestas de la API llevan procedencia.
describe('Transporte y horarios RN9 (Slice 04 + 039)', () => {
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

  describe('Orden de paradas', () => {
    test('GET /api/transporte/paradas devuelve lista en orden estricto de ruta con Pueblo y Cruce distintos', async () => {
      const res = await request(app).get('/api/transporte/paradas?linea=rn9');
      assert.equal(res.status, 200);
      assert.ok(Array.isArray(res.body));
      assert.ok(res.body.length >= 11, 'Debe tener las paradas RN9 más Purmamarca Pueblo');

      // orden_en_linea estrictamente creciente
      for (let i = 1; i < res.body.length; i++) {
        assert.ok(res.body[i].orden_en_linea > res.body[i - 1].orden_en_linea);
      }

      assert.equal(res.body[0].slug, 'terminal-jjs');
      assert.equal(res.body[0].tipo, 'terminal');

      const slugs = res.body.map(p => p.slug);
      const expectedInOrder = [
        'terminal-jjs', 'volcan', 'purmamarca-cruce', 'purmamarca-pueblo',
        'maimara', 'tilcara', 'humahuaca',
      ];
      let lastIndex = -1;
      for (const expected of expectedInOrder) {
        const idx = slugs.indexOf(expected);
        assert.ok(idx !== -1, `Falta parada requerida: ${expected}`);
        assert.ok(idx > lastIndex, `Parada ${expected} no está en orden`);
        lastIndex = idx;
      }

      // R5: Pueblo es parada distinta del cruce, sin coordenadas hasta Q1
      const pueblo = res.body.find(p => p.slug === 'purmamarca-pueblo');
      assert.equal(pueblo.tipo, 'parada');
      assert.equal(pueblo.lat, null);
      assert.equal(pueblo.lng, null);
      assert.equal(pueblo.coordenadas, 'pendiente-autorizacion');
    });

    test('GET /api/transporte/paradas con línea inexistente devuelve 404', async () => {
      const res = await request(app).get('/api/transporte/paradas?linea=inexistente');
      assert.equal(res.status, 404);
      assert.ok(res.body.error);
    });
  });

  describe('Regla crítica: Cruce ≠ Pueblo', () => {
    test('Purmamarca Cruce tiene tipo="cruce" y notas explicativas diferenciadas del pueblo', async () => {
      const res = await request(app).get('/api/transporte/paradas?linea=rn9');
      assert.equal(res.status, 200);

      const cruce = res.body.find(p => p.slug === 'purmamarca-cruce');
      assert.ok(cruce, 'Debe existir la parada Purmamarca Cruce');
      assert.equal(cruce.tipo, 'cruce', 'El tipo debe ser estrictamente "cruce"');
      assert.match(cruce.nombre, /cruce/i, 'El nombre debe indicar Cruce');
      assert.ok(cruce.notas, 'Debe contener notas explicativas');
      assert.match(cruce.notas, /no confundir con el pueblo|no es el pueblo/i, 'Las notas deben aclarar que no es el pueblo');
    });

    test('La base de datos rechaza tipos de parada no válidos', async () => {
      await assert.rejects(
        () => query(
          `INSERT INTO parada (linea_id, nombre, slug, orden_en_linea, tipo)
           VALUES ('rn9', 'Parada Invalida', 'parada-invalida', 999, 'tipo_invalido')`,
          [],
          testDbUrl
        ),
        /(violates check constraint|viola la restricci[oó]n.*check)/i
      );
    });
  });

  describe('Estado de la fuente', () => {
    test('GET /api/transporte/fuente reporta el dataset autorizado', async () => {
      const res = await request(app).get('/api/transporte/fuente');
      assert.equal(res.status, 200);
      assert.equal(res.body.ok, true);
      assert.equal(res.body.registros, 896);
      assert.equal(res.body.generado_en, '2026-11-10T01:51:27.355Z');
      assert.equal(res.body.manuales, 0);
      assert.equal(res.body.seed_sin_conciliar, 18);
    });
  });

  describe('Cálculo de próximos servicios (dataset autorizado)', () => {
    test('GET /api/transporte/proximos?origen=terminal-jjs&destino=tilcara&fecha=2026-11-17 devuelve 23 confirmados con procedencia', async () => {
      const res = await request(app).get('/api/transporte/proximos?origen=terminal-jjs&destino=tilcara&fecha=2026-11-17');
      assert.equal(res.status, 200);

      assert.equal(res.body.origen.slug, 'terminal-jjs');
      assert.equal(res.body.destino.slug, 'tilcara');
      assert.equal(res.body.direccion, 'ida');
      assert.equal(res.body.fecha, '2026-11-17');

      const { servicios, pendientes } = res.body;
      assert.equal(servicios.length, 23);
      assert.ok(servicios.some(s => s.id === 'hq-0023'));

      for (const serv of servicios) {
        assert.equal(serv.procedencia, 'dataset');
        assert.equal(serv.salida.estado, 'publicado');
        assert.ok(serv.salida.hora);
        assert.notEqual(serv.llegada.estado, 'publicado');
        assert.equal(serv.cobertura, 'confirmada');
        assert.equal(serv.pendiente, null);
        assert.ok(serv.frecuencia.codigo >= 1 && serv.frecuencia.codigo <= 5);
        assert.ok(serv.frecuencia.texto);
        assert.ok(serv.empresa);
        assert.ok(serv.tipo_servicio);
        assert.ok(serv.destino_final);
        assert.equal(serv.confianza, 'publicado');
        assert.ok(serv.fuente);
        // compatibilidad con la UI actual
        assert.ok(serv.servicio_id);
        assert.ok(serv.hora_salida);
      }

      // hq-0016 (06:15 → La Quiaca) queda pendiente: Tilcara es parada
      // intermedia de su referencia, no un destino final demostrado.
      const h16 = pendientes.find(s => s.id === 'hq-0016');
      assert.ok(h16);
      assert.equal(h16.pendiente.motivo, 'parada-intermedia');
    });

    test('GET /api/transporte/proximos con paradas del terminal (spec 056)', async () => {
      const res = await request(app).get(
        '/api/transporte/proximos?origen=term-libertador-general-san-martin&destino=term-san-salvador-de-jujuy&fecha=2026-12-07'
      );
      assert.equal(res.status, 200);
      assert.equal(res.body.origen.slug, 'term-libertador-general-san-martin');
      assert.equal(res.body.destino.slug, 'term-san-salvador-de-jujuy');
      assert.ok(res.body.servicios.length > 0);
      const balut = res.body.servicios.find(s => s.id === 'term-balut-0-1');
      assert.ok(balut);
      assert.equal(balut.procedencia, 'terminal');
      assert.equal(balut.hora_salida, '11:00');
      assert.equal(balut.hora_llegada, '12:00');
      assert.ok(balut.fuente.includes('Terminal'));
    });

    test('GET /api/transporte/proximos dirección vuelta (Humahuaca -> SS.Jujuy)', async () => {
      const res = await request(app).get('/api/transporte/proximos?origen=humahuaca&destino=terminal-jjs&fecha=2026-11-17');
      assert.equal(res.status, 200);
      assert.equal(res.body.direccion, 'vuelta');
      assert.ok(res.body.servicios.length > 0);

      const primerServicio = res.body.servicios[0];
      assert.ok(primerServicio.duracion_minutos > 0);
      assert.ok(primerServicio.salida.hora);
      assert.ok(primerServicio.llegada.hora);
      assert.equal(primerServicio.llegada.estado, 'estimada');
    });

    test('GET /api/transporte/proximos con filtro ?hora=12:00 devuelve solo salidas posteriores', async () => {
      const res = await request(app).get('/api/transporte/proximos?origen=terminal-jjs&destino=tilcara&hora=12:00&fecha=2026-11-17');
      assert.equal(res.status, 200);
      assert.ok(res.body.servicios.length > 0);

      for (const serv of res.body.servicios) {
        assert.ok(serv.hora_salida >= '12:00', `La hora de salida ${serv.hora_salida} debe ser >= 12:00`);
      }
    });

    test('GET /api/transporte/proximos sin fecha usa el día actual en America/Argentina/Jujuy', async () => {
      const res = await request(app).get('/api/transporte/proximos?origen=terminal-jjs&destino=tilcara');
      assert.equal(res.status, 200);
      assert.match(res.body.fecha, /^\d{4}-\d{2}-\d{2}$/);
      assert.equal(res.body.dia.tipo >= 2, true);
    });

    test('Validación de errores en parámetros origen y destino', async () => {
      // Faltan parámetros
      const resFalta = await request(app).get('/api/transporte/proximos?origen=terminal-jjs');
      assert.equal(resFalta.status, 400);

      // Origen y destino iguales
      const resIguales = await request(app).get('/api/transporte/proximos?origen=tilcara&destino=tilcara');
      assert.equal(resIguales.status, 400);

      // Parada inexistente
      const res404 = await request(app).get('/api/transporte/proximos?origen=inexistente&destino=tilcara');
      assert.equal(res404.status, 404);
    });
  });

  describe('Cobertura pendiente y procedencia', () => {
    test('Ninguna llegada se reporta como publicada y los pendientes llevan motivo', async () => {
      const res = await request(app).get('/api/transporte/proximos?origen=terminal-jjs&destino=purmamarca-cruce&fecha=2026-11-17');
      assert.equal(res.status, 200);

      for (const serv of [...res.body.servicios, ...res.body.pendientes]) {
        assert.notEqual(serv.llegada?.estado, 'publicado');
        if (serv.cobertura === 'pendiente') {
          assert.ok(serv.pendiente && serv.pendiente.motivo);
        }
      }
      // El seed sin conciliar aparece solo como pendiente
      const s0530 = res.body.pendientes.find(s => s.id === 'rn9-ida-0530');
      assert.ok(s0530);
      assert.equal(s0530.procedencia, 'seed-sin-conciliar');
      assert.equal(s0530.llegada.hora, null);
    });

    test('SSJ→Purmamarca Pueblo: 17 confirmados por paradas intermedias; los 10 destino-final siguen pendientes', async () => {
      const res = await request(app).get('/api/transporte/proximos?origen=terminal-jjs&destino=purmamarca-pueblo&fecha=2026-11-17');
      assert.equal(res.status, 200);
      assert.equal(res.body.servicios.length, 17);
      const conMotivo = res.body.pendientes.filter(s =>
        s.procedencia === 'dataset' && ['destino-final-distinto', 'destino-final-ambiguo'].includes(s.pendiente?.motivo));
      assert.equal(conMotivo.length, 10);
    });
  });

  describe('Confianza y fuente en la tabla horario del seed (se conserva)', () => {
    test('Ningún horario en la DB carece de fuente o confianza', async () => {
      const { rows } = await query(
        `SELECT COUNT(*) AS sin_datos
         FROM horario
         WHERE fuente IS NULL OR TRIM(fuente) = '' OR confianza IS NULL`,
        [],
        testDbUrl
      );
      assert.equal(Number(rows[0].sin_datos), 0, 'No debe haber ningún horario sin fuente o confianza');
    });

    test('Todos los valores de confianza son válidos ("publicado", "estimado" o "tiempo-real")', async () => {
      const { rows } = await query(
        `SELECT DISTINCT confianza FROM horario`,
        [],
        testDbUrl
      );
      const permitidos = new Set(['publicado', 'estimado', 'tiempo-real']);
      for (const row of rows) {
        assert.ok(permitidos.has(row.confianza), `Confianza desconocida: ${row.confianza}`);
      }
    });
  });

  describe('Idempotencia del seed', () => {
    test('Ejecutar el seed nuevamente no duplica registros', async () => {
      const countsBefore = await query(
        `SELECT 
           (SELECT count(*) FROM linea) as l_count,
           (SELECT count(*) FROM parada) as p_count,
           (SELECT count(*) FROM horario) as h_count`,
        [],
        testDbUrl
      );

      // Correr de nuevo el seed
      await seed(testDbUrl);

      const countsAfter = await query(
        `SELECT 
           (SELECT count(*) FROM linea) as l_count,
           (SELECT count(*) FROM parada) as p_count,
           (SELECT count(*) FROM horario) as h_count`,
        [],
        testDbUrl
      );

      assert.equal(countsAfter.rows[0].l_count, countsBefore.rows[0].l_count);
      assert.equal(countsAfter.rows[0].p_count, countsBefore.rows[0].p_count);
      assert.equal(countsAfter.rows[0].h_count, countsBefore.rows[0].h_count);
    });
  });
});
