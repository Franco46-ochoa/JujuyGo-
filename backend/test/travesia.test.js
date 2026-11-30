import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/index.js';

// Spec 039: /travesia/contexto y /travesia/validar ya no leen la tabla
// `horario`/`parada`; consultan la fuente (dataset + manuales + seed sin
// conciliar) inyectable. El stub reproduce el contrato de fuente.js:
// servicios({origen,destino,fecha}) → {servicios, pendientes} con
// salida/llegada estructuradas; paradas(); horariosContexto(); estado().
function servicioStub(id, salida, llegada) {
  return {
    id,
    servicio_id: id,
    procedencia: 'dataset',
    salida: { hora: salida, estado: 'publicado' },
    llegada: { hora: llegada, estado: 'estimada' },
    cobertura: 'confirmada',
    pendiente: null,
    confianza: 'publicado',
    fuente: 'Horarios Quebrada (horario-quebrada.netlify.app)',
  };
}

const fuenteValidar = {
  estado: () => ({ ok: true, registros: 896, generado_en: '2026-11-10T01:51:27.355Z' }),
  paradas: () => [],
  horariosContexto: () => [],
  servicios: ({ origen, destino }) => {
    if (origen === 'terminal-jjs' && destino === 'tilcara') {
      return { servicios: [servicioStub('ida-temprano', '05:30', '07:05')], pendientes: [] };
    }
    if (origen === 'tilcara' && destino === 'terminal-jjs') {
      return { servicios: [servicioStub('vuelta-tarde', '19:45', '21:20')], pendientes: [] };
    }
    return { servicios: [], pendientes: [] };
  },
};

function crearAppDePrueba(fuente = fuenteValidar) {
  const pool = {
    async query(sql) {
      if (sql.includes('FROM lugar')) {
        return {
          rows: [{
            slug: 'tilcara',
            nombre: 'Tilcara',
            datos_json: { localidad: 'Tilcara' },
          }],
        };
      }
      throw new Error('Consulta inesperada en el test de travesía');
    },
  };
  return createApp({ pool, fuente });
}

describe('POST /api/travesia/validar', () => {
  test('devuelve los tramos RN9 confirmados que permiten completar el plan', async () => {
    const response = await request(crearAppDePrueba())
      .post('/api/travesia/validar')
      .send({
        dias: [{
          origen: 'terminal-jjs',
          cierre: 'terminal-jjs',
          eventos: [{ lugar: 'tilcara', hora: '08:00', duracion_minutos: 120 }],
        }],
      });

    assert.equal(response.status, 200);
    assert.equal(response.body.validado, true);
    assert.deepEqual(response.body.tramos.map(tramo => tramo.servicio_id), ['ida-temprano', 'vuelta-tarde']);
  });

  test('propone una corrección cuando el regreso no llega antes de la hora de cierre', async () => {
    const response = await request(crearAppDePrueba())
      .post('/api/travesia/validar')
      .send({
        dias: [{
          origen: 'terminal-jjs',
          cierre: 'terminal-jjs',
          eventos: [{ lugar: 'tilcara', hora: '20:00', duracion_minutos: 120 }],
        }],
      });

    assert.equal(response.status, 200);
    assert.equal(response.body.validado, false);
    assert.equal(response.body.conflictos[0].tipo, 'regreso-no-llega-a-tiempo');
    assert.ok(response.body.conflictos[0].propuesta);
  });

  test('un tramo solo con pendientes nunca cierra: cobertura-pendiente', async () => {
    const fuentePendiente = {
      ...fuenteValidar,
      servicios: () => ({
        servicios: [],
        pendientes: [{
          id: 'hq-0595',
          salida: { hora: '08:40', estado: 'publicado' },
          llegada: { hora: null, estado: null },
          cobertura: 'pendiente',
          pendiente: { motivo: 'parada-intermedia', pregunta: 'Q3' },
          procedencia: 'dataset',
          confianza: 'publicado',
          fuente: 'Horarios Quebrada (horario-quebrada.netlify.app)',
        }],
      }),
    };
    const pool = {
      async query(sql) {
        if (sql.includes('FROM lugar')) {
          return {
            rows: [{
              slug: 'cerro-siete-colores',
              nombre: 'Cerro de los Siete Colores',
              datos_json: { localidad: 'Purmamarca' },
            }],
          };
        }
        throw new Error('Consulta inesperada');
      },
    };
    const response = await request(createApp({ pool, fuente: fuentePendiente }))
      .post('/api/travesia/validar')
      .send({
        dias: [{
          origen: 'tilcara',
          cierre: 'tilcara',
          eventos: [{ lugar: 'cerro-siete-colores', hora: '10:00', duracion_minutos: 120 }],
        }],
      });

    assert.equal(response.status, 200);
    assert.equal(response.body.validado, false);
    assert.equal(response.body.conflictos[0].tipo, 'cobertura-pendiente');
    assert.match(response.body.conflictos[0].mensaje, /pendientes de verificación/);
  });

  test('rechaza planes incompletos', async () => {
    const response = await request(crearAppDePrueba())
      .post('/api/travesia/validar')
      .send({ dias: [{ eventos: [{ hora: '10:00' }] }] });

    assert.equal(response.status, 400);
    assert.match(response.body.error, /lugar y hora/);
  });

  test('rechaza termina_en vacío o no textual', async () => {
    for (const termina_en of ['', 42]) {
      const response = await request(crearAppDePrueba())
        .post('/api/travesia/validar')
        .send({
          termina_en,
          dias: [{
            origen: 'terminal-jjs',
            eventos: [{ lugar: 'tilcara', hora: '08:00', duracion_minutos: 120 }],
          }],
        });

      assert.equal(response.status, 400);
    }
  });
});

describe('GET /api/travesia/contexto', () => {
  test('devuelve paradas de la fuente ordenadas y horarios proyectados', async () => {
    const fuenteContexto = {
      estado: () => ({ ok: true, generado_en: '2026-11-10T01:51:27.355Z', registros: 896 }),
      paradas: () => [
        { slug: 'volcan', nombre: 'Volcán', orden_en_linea: 2, tipo: 'parada', lat: -23.9167, lng: -65.4667 },
        { slug: 'purmamarca-cruce', nombre: 'Purmamarca Cruce', orden_en_linea: 3, tipo: 'cruce', lat: -23.7431, lng: -65.4678 },
        {
          slug: 'purmamarca-pueblo', nombre: 'Purmamarca Pueblo', orden_en_linea: 3.5, tipo: 'parada',
          lat: null, lng: null, coordenadas: 'pendiente-autorizacion',
        },
      ],
      horariosContexto: () => [{
        servicio_id: 'hq-0001',
        direccion: 'ida',
        frecuencia: 1,
        paradas: [
          { slug: 'terminal-jjs', orden_en_linea: 1, hora: '06:15', confianza: 'publicado', fuente: 'Horarios Quebrada' },
          { slug: 'tilcara', orden_en_linea: 5, hora: '08:00', confianza: 'estimado', fuente: 'Horarios Quebrada' },
        ],
      }],
      servicios: () => ({ servicios: [], pendientes: [] }),
    };

    const response = await request(createApp({ pool: {}, fuente: fuenteContexto })).get('/api/travesia/contexto');

    assert.equal(response.status, 200);
    assert.deepEqual(response.body.paradas.map(parada => parada.slug),
      ['volcan', 'purmamarca-cruce', 'purmamarca-pueblo']);
    const pueblo = response.body.paradas.find(p => p.slug === 'purmamarca-pueblo');
    assert.equal(pueblo.lat, null);
    assert.equal(pueblo.coordenadas, 'pendiente-autorizacion');
    assert.deepEqual(response.body.horarios[0].paradas.map(parada => parada.hora), ['06:15', '08:00']);
    assert.equal(response.body.fuente.ok, true);
    assert.equal(response.body.fuente.generado_en, '2026-11-10T01:51:27.355Z');
  });

  test('incluye los márgenes de traslado y los lugares con acceso local', async () => {
    const fuenteMinima = {
      estado: () => ({ ok: true, generado_en: null, registros: 0 }),
      paradas: () => [],
      horariosContexto: () => [],
      servicios: () => ({ servicios: [], pendientes: [] }),
    };
    const app = createApp({ pool: {}, fuente: fuenteMinima });

    const response = await request(app).get('/api/travesia/contexto');

    assert.equal(response.status, 200);
    assert.equal(response.body.margenes.base_minutos, 15);
    assert.equal(response.body.margenes.acceso_local_minutos, 30);
    assert.ok(response.body.margenes.accesos_locales.includes('purmamarca-cruce'));
  });
});
