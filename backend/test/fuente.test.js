import { describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createFuente, fuente, hashCanonico } from '../src/transporte/fuente.js';
import { salidasIda, salidasVuelta } from '../src/seed.js';
import { createApp } from '../src/index.js';
import request from 'supertest';
import datasetReal from '../src/data/horario-quebrada.js';
import { MANUALES } from '../src/transporte/manuales.js';
import { urlDescartable, assertDescartable } from './helpers/db.js';
import pg from 'pg';
import { MANUALES_CON_ENTRADA } from './fixtures/manuales-con-entrada.js';
import { clonarDataset, manifiestoPara, MANIFIESTO_SANO } from './fixtures/dataset-helpers.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const MARTES = '2026-11-17';
const SABADO = '2026-11-21';
const FERIADO = '2026-11-23';

const servicio = (r, id) => r.servicios.find(s => s.id === id);
const pendiente = (r, id) => r.pendientes.find(s => s.id === id);

describe('integridad de la fuente (spec 039 §2)', () => {
  test('dataset autorizado: estado ok, 896 registros, hash canónico d4c832b4…', () => {
    const e = fuente.estado();
    assert.equal(e.ok, true);
    assert.equal(e.registros, 896);
    assert.equal(e.generado_en, '2026-11-10T01:51:27.355Z');
    assert.equal(e.manuales, 0);
    assert.equal(e.seed_sin_conciliar, 18);
    assert.ok(MANIFIESTO_SANO.sha256.startsWith('d4c832b4'));
  });

  test('fixtures rotos: ausente, estructura incompleta, hora inválida, id duplicado, hash distinto', () => {
    const sinDataset = createFuente({ dataset: null });
    assert.equal(sinDataset.estado().ok, false);
    assert.match(sinDataset.estado().error, /ausente/);

    const incompleto = clonarDataset();
    delete incompleto.tiempos_viaje;
    const fIncompleto = createFuente({ dataset: incompleto, manifest: manifiestoPara(incompleto) });
    assert.equal(fIncompleto.estado().ok, false);

    const horaMala = clonarDataset();
    horaMala.horarios[0].hora = '99:99';
    const fHora = createFuente({ dataset: horaMala, manifest: manifiestoPara(horaMala) });
    assert.equal(fHora.estado().ok, false);
    assert.match(fHora.estado().error, /hora inválida/);

    const duplicado = clonarDataset();
    duplicado.horarios[1].id = duplicado.horarios[0].id;
    const fDup = createFuente({ dataset: duplicado, manifest: manifiestoPara(duplicado) });
    assert.equal(fDup.estado().ok, false);
    assert.match(fDup.estado().error, /id duplicado/);

    const hashMalo = createFuente({
      dataset: clonarDataset(),
      manifest: { ...manifiestoPara(clonarDataset()), sha256: 'f'.repeat(64) },
    });
    assert.equal(hashMalo.estado().ok, false);
    assert.match(hashMalo.estado().error, /sha256/);
  });

  test('fuente rota no sirve registros hq-* ni los reemplaza por seed', () => {
    const rota = createFuente({ dataset: null });
    const r = rota.servicios({ origen: 'terminal-jjs', destino: 'tilcara', fecha: MARTES, limite: null });
    assert.equal(r.fuente.ok, false);
    assert.equal(r.servicios.length, 0);
    assert.ok(r.pendientes.every(s => s.procedencia === 'seed-sin-conciliar'));
    assert.ok(!r.pendientes.some(s => s.id.startsWith('hq-')));
  });

  test('fuente rota + entradas manuales: los manuales siguen apareciendo', () => {
    const rota = createFuente({ dataset: null, manuales: MANUALES_CON_ENTRADA });
    const r = rota.servicios({ origen: 'tilcara', destino: 'purmamarca-pueblo', fecha: MARTES, limite: null });
    assert.equal(r.servicios.length, 1);
    assert.equal(r.servicios[0].procedencia, 'manual-verificado');
  });

  test('fuente rota: los endpoints responden 200 con fuente.ok=false y sin hq-*; /api/lugares sigue 200', async () => {
    const rota = createFuente({ dataset: null });
    const pool = {
      async query(sql) {
        if (sql.includes('FROM lugar')) return { rows: [] };
        if (sql.includes('FROM zona')) return { rows: [] };
        return { rows: [] };
      },
    };
    const app = createApp({ pool, fuente: rota });

    const prox = await request(app).get('/api/transporte/proximos?origen=terminal-jjs&destino=tilcara&fecha=2026-11-17');
    assert.equal(prox.status, 200);
    assert.equal(prox.body.fuente.ok, false);
    assert.ok(prox.body.fuente.error);
    assert.ok(!prox.body.servicios.some(s => s.id?.startsWith('hq-')));
    assert.ok(prox.body.pendientes.every(s => s.procedencia === 'seed-sin-conciliar'));

    // Catálogo no se ve afectado por la fuente de horarios.
    const lugares = await request(app).get('/api/lugares');
    assert.equal(lugares.status, 200);
  });
});

describe('reglas R1–R9', () => {
  test('R1/R3 sentido: Humahuaca→SSJ no incluye salidas desde SSJ ni Tilcara', () => {
    const r = fuente.servicios({ origen: 'humahuaca', destino: 'sansalvadordejujuy', fecha: MARTES, limite: null });
    const todos = [...r.servicios, ...r.pendientes];
    assert.ok(todos.length > 0);
    // Cada registro del dataset salió publicado solo en su origen_id: en este
    // tramo todos tienen que haber salido de Humahuaca (id 24).
    const porId = new Map(datasetReal.horarios.map(h => [h.id, h]));
    for (const s of todos) {
      if (s.procedencia === 'dataset') {
        assert.equal(porId.get(s.id)?.origen_id, 24, `${s.id} no salió de Humahuaca`);
      } else if (s.procedencia === 'seed-sin-conciliar') {
        assert.match(s.id, /^rn9-vta-/);
      }
    }
  });

  test('R3 SSJ→Tilcara martes: 23 confirmados, hq-0023 incluido; hq-0016 pendiente parada-intermedia', () => {
    const r = fuente.servicios({ origen: 'terminal-jjs', destino: 'tilcara', fecha: MARTES, limite: null });
    assert.equal(r.servicios.length, 23);
    const h23 = servicio(r, 'hq-0023');
    assert.ok(h23);
    assert.equal(h23.procedencia, 'dataset');
    assert.equal(h23.salida.estado, 'publicado');
    assert.equal(h23.cobertura, 'confirmada');
    const h16 = pendiente(r, 'hq-0016');
    assert.ok(h16);
    assert.equal(h16.pendiente.motivo, 'parada-intermedia');
    assert.equal(h16.pendiente.pregunta, 'Q5');
  });

  test('R3 destino final: humahuaca→SSJ desde 15:00 trae hq-0758; hq-0761 pendiente Q4', () => {
    const r = fuente.servicios({
      origen: 'humahuaca', destino: 'sansalvadordejujuy',
      desde: '15:00', fecha: MARTES, limite: null,
    });
    const h758 = servicio(r, 'hq-0758');
    assert.ok(h758);
    assert.equal(h758.cobertura, 'confirmada');
    assert.deepEqual(h758.rapid_stops, [22, 23]);
    const h761 = pendiente(r, 'hq-0761');
    assert.ok(h761);
    assert.equal(h761.pendiente.motivo, 'destino-final-distinto');
    assert.equal(h761.pendiente.pregunta, 'Q4');
    assert.equal(h761.destino_final, 'Perico');
  });

  test('R3 Pueblo→Humahuaca martes: 14 confirmados, exactamente hq-0527/hq-0551 con referencia 24, por_dia=3', () => {
    const r = fuente.servicios({ origen: 'purmamarca-pueblo', destino: 'humahuaca', fecha: MARTES, limite: null });
    assert.equal(r.servicios.length, 14);
    const refPendientes = r.pendientes.filter(s => s.pendiente?.motivo === 'destino-final-distinto');
    assert.deepEqual(refPendientes.map(s => s.id).sort(), ['hq-0527', 'hq-0551']);
    assert.equal(r.excluidos.por_dia, 3);
  });

  test('R4 día: sábado excluye f2; feriado se comporta como día 5; martes excluye f3/f4/f5', () => {
    const sab = fuente.servicios({ origen: 'humahuaca', destino: 'sansalvadordejujuy', fecha: SABADO, limite: null });
    assert.ok(sab.servicios.every(s => s.frecuencia.codigo !== 2));
    assert.equal(sab.dia.tipo, 4);

    const fer = fuente.servicios({ origen: 'humahuaca', destino: 'sansalvadordejujuy', fecha: FERIADO, limite: null });
    assert.equal(fer.dia.tipo, 5);
    assert.equal(fer.dia.feriado, true);
    assert.ok(fer.servicios.every(s => [1, 3, 5].includes(s.frecuencia.codigo)));

    const mar = fuente.servicios({ origen: 'humahuaca', destino: 'sansalvadordejujuy', fecha: MARTES, limite: null });
    assert.ok(mar.servicios.every(s => [1, 2].includes(s.frecuencia.codigo)));
  });

  test('R6 frecuencia: el código se preserva y el texto se proyecta', () => {
    const r = fuente.servicios({ origen: 'terminal-jjs', destino: 'tilcara', fecha: MARTES, limite: null });
    const h23 = servicio(r, 'hq-0023');
    assert.equal(h23.frecuencia.codigo, 2);
    assert.equal(h23.frecuencia.texto, 'Lunes a viernes (no feriados)');
  });

  test('R5/R3 Tilcara→Pueblo martes: 19 confirmados; hq-0595 confirmado por parada intermedia', () => {
    const r = fuente.servicios({ origen: 'tilcara', destino: 'purmamarca-pueblo', fecha: MARTES, limite: null });
    assert.equal(r.servicios.length, 19);
    const h595 = servicio(r, 'hq-0595');
    assert.ok(h595);
    assert.equal(h595.cobertura, 'confirmada');
    assert.ok(r.pendientes.length > 1, 'los demás registros 21→10 del día también quedan pendientes');
  });

  test('R5 SSJ→Pueblo: 17 confirmados por paradas intermedias; los 10 registros 10→19 pendientes con su motivo', () => {
    const r = fuente.servicios({ origen: 'terminal-jjs', destino: 'purmamarca-pueblo', fecha: MARTES, limite: null });
    assert.equal(r.servicios.length, 17);
    const conRef = r.pendientes.filter(s =>
      s.procedencia === 'dataset' &&
      ['destino-final-distinto', 'destino-final-ambiguo'].includes(s.pendiente?.motivo));
    const ids = conRef.map(s => s.id).sort();
    assert.deepEqual(ids, ['hq-0020', 'hq-0030', 'hq-0058', 'hq-0080', 'hq-0096',
      'hq-0115', 'hq-0137', 'hq-0152', 'hq-0192', 'hq-0206']);
    const h137 = pendiente(r, 'hq-0137');
    assert.equal(h137.pendiente.motivo, 'destino-final-ambiguo');
    assert.equal(h137.pendiente.pregunta, 'Q6');
    assert.equal(h137.destino_final, 'Purmamarca');
  });

  test('R7 urbanos fuera: ningún registro Urbano entra en consultas interurbanas', () => {
    const r = fuente.servicios({ origen: 'terminal-jjs', destino: 'tilcara', fecha: MARTES, limite: null });
    const todos = [...r.servicios, ...r.pendientes];
    assert.ok(todos.every(s => s.tipo_servicio === null || !/urbano/i.test(s.tipo_servicio)));
  });

  test('R8 manual: fixture con entrada produce manual-verificado y cobertura confirmada', () => {
    const f = createFuente({ manuales: MANUALES_CON_ENTRADA });
    const r = f.servicios({ origen: 'tilcara', destino: 'purmamarca-pueblo', fecha: MARTES, limite: null });
    const man = servicio(r, 'man-tilcara-pueblo-0915');
    assert.ok(man);
    assert.equal(man.procedencia, 'manual-verificado');
    assert.equal(man.salida.estado, 'manual-verificado');
    assert.equal(man.cobertura, 'confirmada');
    assert.equal(man.llegada.hora, null);
  });

  test('R8 manual: manuales.js vacío no produce servicios manuales', () => {
    assert.equal(MANUALES.length, 0);
    const r = fuente.servicios({ origen: 'tilcara', destino: 'purmamarca-pueblo', fecha: MARTES, limite: null });
    assert.ok(r.servicios.every(s => s.procedencia !== 'manual-verificado'));
  });

  test('R9 seed: rn9-ida-0530 pendiente en terminal-jjs sin llegada ni parada Tilcara', () => {
    const r = fuente.servicios({ origen: 'terminal-jjs', destino: 'tilcara', fecha: MARTES, limite: null });
    const s0530 = pendiente(r, 'rn9-ida-0530');
    assert.ok(s0530);
    assert.equal(s0530.procedencia, 'seed-sin-conciliar');
    assert.equal(s0530.salida.hora, '05:30');
    assert.equal(s0530.salida.estado, 'pendiente-verificacion');
    assert.equal(s0530.llegada.hora, null);
    assert.equal(s0530.llegada.estado, null);
    assert.equal(s0530.empresa, 'Panamericano');
  });

  test('R9 conciliados: rn9-ida-0615 no aparece; rn9-ida-0700 y hq-0023 son dos entradas', () => {
    const r = fuente.servicios({ origen: 'terminal-jjs', destino: 'tilcara', fecha: MARTES, limite: null });
    assert.ok(!pendiente(r, 'rn9-ida-0615'));
    assert.ok(!servicio(r, 'rn9-ida-0615'));
    assert.ok(pendiente(r, 'rn9-ida-0700'));
    assert.ok(servicio(r, 'hq-0023'));
  });

  test('R9 las 23 entradas del seed siguen exportadas y sin cambios (snapshot)', () => {
    assert.deepEqual(salidasIda.map(s => [s.id, s.empresa, s.hora, s.hasta]), [
      ['rn9-ida-0530', 'Panamericano', '05:30', 'la-quiaca'],
      ['rn9-ida-0615', 'Panamericano', '06:15', 'la-quiaca'],
      ['rn9-ida-0700', 'Panamericano', '07:00', 'humahuaca'],
      ['rn9-ida-0705', 'Evelia', '07:05', 'humahuaca'],
      ['rn9-ida-0745', 'Panamericano', '07:45', 'humahuaca'],
      ['rn9-ida-0915', 'Evelia', '09:15', 'humahuaca'],
      ['rn9-ida-0930', 'Panamericano', '09:30', 'la-quiaca'],
      ['rn9-ida-1100', 'Panamericano', '11:00', 'humahuaca'],
      ['rn9-ida-1230', 'Evelia', '12:30', 'humahuaca'],
      ['rn9-ida-1400', 'Panamericano', '14:00', 'la-quiaca'],
      ['rn9-ida-1600', 'Evelia', '16:00', 'humahuaca'],
      ['rn9-ida-1730', 'Panamericano', '17:30', 'humahuaca'],
      ['rn9-ida-1900', 'Evelia', '19:00', 'humahuaca'],
      ['rn9-ida-2030', 'Panamericano', '20:30', 'la-quiaca'],
    ]);
    assert.deepEqual(salidasVuelta.map(s => [s.id, s.empresa, s.horaOrigen, s.desde]), [
      ['rn9-vta-0600', 'Evelia', '06:00', 'humahuaca'],
      ['rn9-vta-0730', 'Panamericano', '07:30', 'humahuaca'],
      ['rn9-vta-0740', 'Panamericano', '05:00', 'la-quiaca'],
      ['rn9-vta-1130', 'Evelia', '11:30', 'humahuaca'],
      ['rn9-vta-1330', 'Panamericano', '13:30', 'humahuaca'],
      ['rn9-vta-1530', 'Evelia', '15:30', 'humahuaca'],
      ['rn9-vta-1700', 'Panamericano', '17:00', 'humahuaca'],
      ['rn9-vta-1900', 'Evelia', '19:00', 'humahuaca'],
      ['rn9-vta-1910', 'Panamericano', '16:30', 'la-quiaca'],
    ]);
  });

  test('R4 llegada: nunca publicada; Pueblo→Humahuaca usa el diccionario', () => {
    const r = fuente.servicios({ origen: 'purmamarca-pueblo', destino: 'humahuaca', fecha: MARTES, limite: null });
    const todos = [...r.servicios, ...r.pendientes];
    assert.ok(todos.length > 0);
    for (const s of todos) {
      assert.notEqual(s.llegada.estado, 'publicado');
      if (s.llegada.hora !== null) assert.equal(s.llegada.estado, 'estimada');
    }
    const localPurma = r.servicios.find(s => /purmamarca/i.test(s.tipo_servicio ?? ''));
    if (localPurma) assert.equal(localPurma.duracion_minutos, 75);
  });
});

describe('piloto 17–19/11/2026 (spec §4)', () => {
  test('el día Tilcara→Pueblo valida con cobertura confirmada (spec 056); el plan falla solo por día vacío', async () => {
    const pool = {
      async query(sql) {
        if (sql.includes('FROM lugar')) {
          return {
            rows: [
              { slug: 'pucara-de-tilcara', nombre: 'Pucará de Tilcara', datos_json: { localidad: 'Tilcara' } },
              { slug: 'cerro-siete-colores', nombre: 'Cerro de los Siete Colores', datos_json: { localidad: 'Purmamarca' } },
            ],
          };
        }
        throw new Error('consulta inesperada');
      },
    };
    const app = createApp({ pool, fuente });
    const response = await request(app)
      .post('/api/travesia/validar')
      .send({
        dias: [
          {
            fecha: '2026-11-17',
            origen: 'terminal-jjs',
            cierre: 'terminal-jjs',
            eventos: [{ lugar: 'pucara-de-tilcara', hora: '10:00', duracion_minutos: 120 }],
          },
          {
            fecha: '2026-11-18',
            origen: 'tilcara',
            cierre: 'tilcara',
            eventos: [{ lugar: 'cerro-siete-colores', hora: '10:00', duracion_minutos: 120 }],
          },
          {
            fecha: '2026-11-19',
            origen: 'tilcara',
            cierre: 'terminal-jjs',
            eventos: [],
          },
        ],
      });

    assert.equal(response.status, 200);
    assert.equal(response.body.validado, false); // el día 3 queda vacío
    const dia2 = response.body.plan.dias[1];
    assert.equal(dia2.validado, true);
    const conflictoDia2 = response.body.conflictos.filter(c => c.dia === 2);
    assert.equal(conflictoDia2.length, 0,
      `día 2 sin conflictos: ${JSON.stringify(conflictoDia2)}`);
    assert.ok(response.body.conflictos.some(c => c.dia === 3 && c.tipo === 'dia-vacio'));
  });
});

describe('manual → validador (spec §tests 10)', () => {
  test('una entrada manual-verificado resuelve un tramo Tilcara→Pueblo en /travesia/validar', async () => {
    // El validador elige la salida confirmada más tardía que llega a tiempo.
    // Con la cobertura del terminal (spec 056) el dataset ya confirma el
    // tramo, así que el manual necesita un horario competitivo para ganar.
    const manualesConLlegada = MANUALES_CON_ENTRADA.map(m => ({ ...m, hora: '11:20', llegada: '11:40' }));
    const fuenteManual = createFuente({ manuales: manualesConLlegada });
    const pool = {
      async query(sql) {
        if (sql.includes('FROM lugar')) {
          return {
            rows: [
              { slug: 'pucara-de-tilcara', nombre: 'Pucará de Tilcara', datos_json: { localidad: 'Tilcara' } },
              { slug: 'cerro-siete-colores', nombre: 'Cerro de los Siete Colores', datos_json: { localidad: 'Purmamarca' } },
            ],
          };
        }
        throw new Error('consulta inesperada');
      },
    };
    const app = createApp({ pool, fuente: fuenteManual });
    const response = await request(app)
      .post('/api/travesia/validar')
      .send({
        dias: [
          {
            fecha: '2026-11-17',
            origen: 'tilcara',
            cierre: 'tilcara',
            eventos: [
              { lugar: 'pucara-de-tilcara', hora: '07:00', duracion_minutos: 60 },
              { lugar: 'cerro-siete-colores', hora: '12:00', duracion_minutos: 120 },
            ],
          },
        ],
      });

    assert.equal(response.status, 200);
    const tramoIda = response.body.tramos.find(
      t => t.origen === 'tilcara' && t.destino === 'purmamarca-pueblo' && t.etiqueta === 'visita',
    );
    assert.ok(tramoIda, `no hay tramo Tilcara→Pueblo resuelto: ${JSON.stringify(response.body.tramos)}`);
    assert.ok(
      JSON.stringify(tramoIda).includes('man-tilcara-pueblo-0915'),
      `el tramo no usa la entrada manual: ${JSON.stringify(tramoIda)}`,
    );
    const conflictoIda = response.body.conflictos.find(
      c => c.dia === 1 && c.tramo?.origen === 'tilcara' && c.tramo?.destino === 'purmamarca-pueblo',
    );
    assert.equal(conflictoIda, undefined, `el tramo manual quedó en conflicto: ${JSON.stringify(conflictoIda)}`);
  });
});

describe('hash canónico (spec §2)', () => {
  test('hash-dataset.mjs imprime el hash del manifiesto', () => {
    const salida = execFileSync('node', [
      join(ROOT, 'scripts', 'hash-dataset.mjs'),
      join(ROOT, 'src', 'data', 'horario-quebrada.js'),
    ], { encoding: 'utf8' });
    const hashImpreso = salida.trim().split(/\s+/)[0];
    assert.ok(hashImpreso.startsWith('d4c832b4'), salida);
    assert.equal(hashImpreso, MANIFIESTO_SANO.sha256);
  });

  test('hashCanonico es insensible al orden de claves de objetos', () => {
    const a = { meta: { x: 1, y: 2 }, lista: [{ a: 1, b: 2 }] };
    const b = { lista: [{ b: 2, a: 1 }], meta: { y: 2, x: 1 } };
    assert.equal(hashCanonico(a), hashCanonico(b));
  });
});

describe('guard de base descartable (B-01)', () => {
  test('rechaza bases no descartables', () => {
    assert.throws(() => urlDescartable('postgres://jujuygo_wt@localhost/jujuygo_test'), /no permitida/);
    assert.throws(() => urlDescartable('postgres://jujuygo_wt@localhost/jujuygo'), /no permitida/);
    assert.throws(() => urlDescartable('postgres://jujuygo_wt@abc.supabase.com/jujuygo_test_wt_01'), /host no permitido/);
    assert.throws(() => urlDescartable('postgres://jujuygo@localhost/jujuygo_test_wt_01'), /usuario no permitido/);
    assert.throws(() => urlDescartable(''), /no está definida/);
    const guardada = process.env.DATABASE_URL_TEST;
    try {
      delete process.env.DATABASE_URL_TEST;
      assert.throws(() => urlDescartable(), /no está definida/);
    } finally {
      if (guardada !== undefined) process.env.DATABASE_URL_TEST = guardada;
    }
  });

  test('acepta una base del pool', () => {
    assert.equal(
      urlDescartable('postgres://jujuygo_wt@localhost/jujuygo_test_wt_01'),
      'postgres://jujuygo_wt@localhost/jujuygo_test_wt_01',
    );
    assert.equal(
      urlDescartable('postgres://jujuygo_wt:secreto@127.0.0.1:5432/jujuygo_test_wt_07'),
      'postgres://jujuygo_wt:secreto@127.0.0.1:5432/jujuygo_test_wt_07',
    );
  });

  test('con DB: una base sin descartable.marca → error', async () => {
    // La base `postgres` no tiene el schema descartable: es el caso negativo
    // real del guard (no hace falta crear otra base).
    const url = new URL(urlDescartable());
    url.pathname = '/postgres';
    const client = new pg.Client({ connectionString: url.toString() });
    await client.connect();
    try {
      await assert.rejects(() => assertDescartable(client));
    } finally {
      await client.end();
    }
  });
});
